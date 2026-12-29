# ClearLedger 6-Screen AI UI Consistency & WebGL2 Runtime Benchmark

> **Disclosure:** First-party reproducible reference benchmark published by the ScreenBench team (`2026-12-29`). Every consistency metric below is deterministically computed by [`audit.mjs`](./audit.mjs) against the 12 raw HTML files in this folder; every WebGL2 runtime number was measured in Chromium with instrumented `gl.drawArrays` call counts. Independent reproductions across additional models (Claude, GPT, Gemini, DeepSeek) and mobile devices are welcome via PR.

![ClearLedger 6-Screen Comparison: Prompt-Only Baseline vs. ScreenBench MCP](./benchmark-compare.webp)

## 1. What This Benchmark Measures

AI coding agents (Claude Code, Cursor, Codex) rarely fail on Screen 1. They fail on **Screens 2 through 6**, where context drift causes each page to invent a new background tint, border radius, bottom-bar height, heading scale, and font stack.

Both arms implement the exact same 6-screen mobile finance product brief (**ClearLedger**, `390×844` viewport, [`prompt.md`](./prompt.md)):

| Arm | Directory | Approach |
| --- | --- | --- |
| **Arm A (Baseline)** | [`baseline-prompt-only/`](./baseline-prompt-only/) | Standalone per-screen HTML/CSS generated from natural-language prompts with no shared design tokens |
| **Arm B (ScreenBench MCP)** | [`with-screenbench-mcp/`](./with-screenbench-mcp/) | 6 screens anchored to ScreenBench's MIT-licensed [`tokens.css`](./with-screenbench-mcp/tokens.css) (`fintech` style) + shared [`layout.css`](./with-screenbench-mcp/layout.css) |

### Reproduce the Structural Audit in 1 Second (Zero Dependencies)

Requires Node.js 18+:

```bash
git clone https://github.com/xintu1314/screenbench.git
cd screenbench
node benchmarks/6-screen-finance-app/audit.mjs
```

### Measured Structural Consistency Results ([`results.json`](./results.json))

| Metric (6 Screens · `390×844`) | Arm A · Prompt-Only Baseline | Arm B · With ScreenBench MCP | Delta |
| --- | ---: | ---: | --- |
| **Unique Hardcoded Hex Colors in Screens** | `53` | `0` | **-100%** |
| **Total Hardcoded Color Refs in Screens** | `110` | `0` | **-100%** |
| **CSS Custom Property (`var(--*)`) Refs** | `0` | `51` | Shared token graph |
| **Design-Token Compliance Rate** | `0%` | **`100%`** | **+100 pp** |
| **Distinct Screen Backgrounds** | `6` (light, dark, beige, mint...) | **`1`** | Locked to `var(--bg)` |
| **Distinct Card Border Radii** | `4` | **`1`** | Locked to `var(--radius)` |
| **Distinct Bottom Nav Heights** | `5` | **`1`** | Locked in `layout.css` |
| **Distinct H1 Font Sizes** | `6` | **`1`** | Locked typographic scale |
| **Distinct Font Stacks** | `6` | **`1`** | Single system stack |
| **Per-Screen Inline CSS Bytes** | `7,213 B` (`0 B` shared) | **`1,441 B`** (`+ 5,189 B` shared) | **-80% per-screen CSS duplication** |

> **Scope note:** This measures **structural CSS & design-token drift** across the 12 checked-in HTML artifacts. It does *not* claim to measure LLM wall-clock build time, API token cost, or subjective aesthetic taste across every coding agent.

---

## 2. WebGL2 Liquid Glass Payload & Runtime Benchmark ([`webgl2-results.json`](./webgl2-results.json))

### Static Payload Audit (All 14 Standalone WebGL2 Liquid Glass Components)

Measured across all 14 `optics-*` Liquid Glass components (HTML + CSS + GLSL + JS combined, gzip level 9):

| Metric | Measured Value |
| --- | --- |
| **Raw Size (HTML + CSS + GLSL + JS)** | `11.4 – 14.4 KB` (`11,676 – 14,716 B`, median `12.6 KB`) |
| **Gzipped Size (level 9)** | `4.7 – 5.7 KB` (`4,836 – 5,882 B`, median `5.3 KB`) |
| **External Dependencies (Three.js / npm)** | `0` |
| **Shared Offscreen WebGL2 Context Pool** | `14 / 14` (all concurrent instances share **1** `WebGL2RenderingContext`) |
| **`devicePixelRatio` Capped at `≤ 2`** | `14 / 14` |
| **`if (!gl)` Safe Non-WebGL2 Null Guard** | `14 / 14` |
| **Built-in `prefers-reduced-motion` Guard** | `0 / 14` *(known gap — see limitations below)* |

### Live Chromium Frame-Timing Benchmark (`360×240` CSS px @ DPR 2 = `720×480` backing pixels)

**Test Environment:** macOS (`MacIntel`), Apple M1 Pro (`ANGLE Metal Renderer`), Chrome `160.0.0.0`, `1440×900 @ DPR 2` (120Hz ProMotion display). Each scenario ran a 45-frame shader compilation warmup followed by 180 `requestAnimationFrame` samples while instrumenting `gl.drawArrays` to confirm real GPU shader execution and zero mount errors.

| Scenario | Verified Canvases | WebGL2 Contexts | `gl.drawArrays` / 180 Frames | Median Frame (`p50`) | `p95` Frame | Median FPS | Avg FPS | Frames > 25 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **1 Shader · Ambient** (`optics-toggle`) | `1` (`0` errors) | `1` | `181` (`1.01/frame`) | `8.3 ms` | `9.2 ms` | `120.5` | `118.7` | `0 / 180` |
| **1 Shader · Interactive Drag** | `1` (`0` errors) | `1` | `181` (`1.01/frame`) | `8.3 ms` | `9.1 ms` | `120.5` | `119.9` | `0 / 180` |
| **6 Concurrent Shaders · Ambient** | `6` (`0` errors) | **`1`** (pooled) | `1,086` (`6.03/frame`) | `8.3 ms` | `9.3 ms` | `120.5` | `118.0` | `0 / 180` |
| **6 Concurrent Shaders · Interactive Drag** | `6` (`0` errors) | **`1`** (pooled) | `1,086` (`6.03/frame`) | `8.3 ms` | `9.3 ms` | `120.5` | `120.0` | `0 / 180` |
| **6 Concurrent + 4× CPU Throttle · Drag** | `6` (`0` errors) | **`1`** (pooled) | `1,086` (`6.03/frame`) | `8.3 ms` | `16.5 ms` | `120.5` | `111.3` | `1 / 180` |

*Six components tested simultaneously:* `optics-toggle`, `optics-scrubber`, `optics-capsule`, `optics-loupe`, `optics-crown`, `optics-droplets`.

---

## 3. Honest Limitations & Production Guidance

1. **Desktop GPU only (so far):** Frame timing above was captured on an Apple M1 Pro desktop GPU (120Hz). Physical **iPhone Safari** and **mid-range Android** measurements were *not* included in this run. On mobile production pages, limit concurrent live refraction shaders to 1–2 above the fold and pause offscreen canvases with `IntersectionObserver`.
2. **`prefers-reduced-motion` is not auto-wrapped (`0/14`):** Wrap continuous `requestAnimationFrame` loops with `window.matchMedia('(prefers-reduced-motion: reduce)').matches` and fall back to static CSS `backdrop-filter: blur(18px)` when reduced motion is requested or `getContext('webgl2')` returns `null`.
3. **Agent compliance depends on calling `get_design_context()`:** If an AI coding agent skips the MCP tool call, paste the 1-click prompt from ScreenBench Studio or press `C` on drifted elements in `localhost:4310` so `get_feedback()` pins exact DOM selectors.

## 4. Contribute Independent Results

Want to test Claude Code, Cursor, Gemini, or mid-range Android / iOS Safari on [`prompt.md`](./prompt.md)? Open a PR adding your generated screens under `community/<model-date>/` along with the JSON output from `node benchmarks/6-screen-finance-app/audit.mjs`.

- Full bilingual benchmark report: https://screenbench.dev/en/guides/ai-ui-consistency-benchmark.html
- Zero-login live workbench (36 free MIT systems): https://screenbench.dev/studio/?lang=en
