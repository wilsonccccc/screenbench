#!/usr/bin/env node
// Reproducible multi-screen design-token & drift audit (zero external dependencies)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function auditArm(dirName) {
  const dir = path.join(__dirname, dirName);
  const htmlFiles = fs.readdirSync(dir).filter(f => f.endsWith('.html')).sort();
  const sharedCssFiles = fs.readdirSync(dir).filter(f => f.endsWith('.css')).sort();

  const screenBgColors = new Set();
  const cardRadii = new Set();
  const navHeights = new Set();
  const h1Sizes = new Set();
  const fontFamilies = new Set();
  const hardcodedHexInScreens = new Set();
  let totalHardcodedColorRefs = 0;
  let totalCssVarRefs = 0;
  let inlineCssBytes = 0;

  for (const file of htmlFiles) {
    const html = fs.readFileSync(path.join(dir, file), 'utf8');
    const styleBlocks = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map(m => m[1]).join('\n');
    const inlineStyles = [...html.matchAll(/style="([^"]+)"/gi)].map(m => m[1]).join(';');
    const allScreenCss = styleBlocks + '\n' + inlineStyles;
    inlineCssBytes += Buffer.byteLength(allScreenCss, 'utf8');

    const hexMatches = allScreenCss.match(/#[0-9a-fA-F]{3,8}\b/g) || [];
    for (const h of hexMatches) hardcodedHexInScreens.add(h.toLowerCase());
    totalHardcodedColorRefs += hexMatches.length;

    const varMatches = allScreenCss.match(/var\(--[a-zA-Z0-9-]+\)/g) || [];
    totalCssVarRefs += varMatches.length;

    // Extract key structural consistency properties per screen
    const bgM = allScreenCss.match(/body\{[^}]*background:\s*([^;}\n]+)/);
    if (bgM) screenBgColors.add(bgM[1].trim().toLowerCase());

    const cardR = allScreenCss.match(/\.card\{[^}]*border-radius:\s*([^;}\n]+)/);
    if (cardR) cardRadii.add(cardR[1].trim());

    const navH = allScreenCss.match(/\.(?:nav|tabbar)\{[^}]*height:\s*([^;}\n]+)/);
    if (navH) navHeights.add(navH[1].trim());

    const h1M = allScreenCss.match(/h1\{[^}]*font-size:\s*([^;}\n]+)/);
    if (h1M) h1Sizes.add(h1M[1].trim());

    const ffM = allScreenCss.match(/body\{[^}]*font-family:\s*([^;}\n]+)/);
    if (ffM) fontFamilies.add(ffM[1].trim());
  }

  // If arm uses shared external CSS (tokens.css + layout.css), evaluate shared structural properties too
  let sharedCssBytes = 0;
  for (const cf of sharedCssFiles) {
    const css = fs.readFileSync(path.join(dir, cf), 'utf8');
    sharedCssBytes += Buffer.byteLength(css, 'utf8');
    if (cf === 'layout.css') {
      totalCssVarRefs += (css.match(/var\(--[a-zA-Z0-9-]+\)/g) || []).length;
      const bgM = css.match(/body\{[^}]*background:\s*([^;}\n]+)/);
      if (bgM) screenBgColors.add(bgM[1].trim().toLowerCase());
      const cardR = css.match(/\.card\{[^}]*border-radius:\s*([^;}\n]+)/);
      if (cardR) cardRadii.add(cardR[1].trim());
      const navH = css.match(/\.tabbar\{[^}]*height:\s*([^;}\n]+)/);
      if (navH) navHeights.add(navH[1].trim());
      const h1M = css.match(/h1\{[^}]*font-size:\s*([^;}\n]+)/);
      if (h1M) h1Sizes.add(h1M[1].trim());
      const ffM = css.match(/body\{[^}]*font-family:\s*([^;}\n]+)/);
      if (ffM) fontFamilies.add(ffM[1].trim());
    }
  }

  const totalColorAndTokenRefs = totalHardcodedColorRefs + totalCssVarRefs;
  const tokenCompliancePct = totalColorAndTokenRefs
    ? Number(((totalCssVarRefs / totalColorAndTokenRefs) * 100).toFixed(1))
    : 0;

  return {
    arm: dirName,
    screens: htmlFiles.length,
    sharedStylesheets: sharedCssFiles,
    uniqueHardcodedHexInScreens: hardcodedHexInScreens.size,
    hardcodedColorRefsInScreens: totalHardcodedColorRefs,
    cssVarTokenRefs: totalCssVarRefs,
    tokenCompliancePct,
    distinctScreenBackgrounds: screenBgColors.size,
    distinctCardBorderRadii: cardRadii.size,
    distinctBottomNavHeights: navHeights.size,
    distinctH1FontSizes: h1Sizes.size,
    distinctFontStacks: fontFamilies.size,
    perScreenInlineCssBytes: inlineCssBytes,
    sharedCssBytes,
  };
}

const results = {
  benchmark: 'ClearLedger 6-Screen Mobile Finance App (390x844)',
  auditedAt: new Date().toISOString(),
  arms: {
    baseline: auditArm('baseline-prompt-only'),
    withScreenBench: auditArm('with-screenbench-mcp'),
  },
};

fs.writeFileSync(path.join(__dirname, 'results.json'), JSON.stringify(results, null, 2) + '\n');
console.log(JSON.stringify(results, null, 2));
