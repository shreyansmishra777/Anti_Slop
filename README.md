# AntiSlop 3.0

**AI speed. Human design quality.**

AntiSlop is an API-free design linter and redesign engine for static HTML and CSS. It renders a page at three widths, explains what it finds and proposes an editable redesign. You can compare the two pages, approve individual changes and download the result.

![AntiSlop comparing the original NovaBoost page and a proposed redesign, with the findings panel open](docs/screenshots/workspace.png)

## Key features

- **Inspect real layouts.** Review twenty core design patterns, plus checks for contrast, overflow, missing image descriptions and other issues. Each finding includes its severity, affected elements and recommended fix.
- **Choose the scope.** Apply individual fixes, run a cleanup pass or compare alternative layouts in six design directions.
- **Measure the result.** The engine renders the changed source again at 1024, 768 and 390 CSS pixels. A higher score out of 100 means stronger measured design quality.
- **Keep editorial control.** Supply a short design brief, review uncertain claims, edit the source and use session history to undo approvals.
- **Take the work with you.** Export HTML, embedded CSS or a customized improvement prompt. Download the original uploads separately.

## Installation

Download and extract the [v3.0.0 source archive](https://github.com/shreyansmishra777/Anti_Slop/archive/refs/tags/v3.0.0.zip), or clone this release with Git.

```sh
git clone --branch v3.0.0 https://github.com/shreyansmishra777/Anti_Slop.git
cd Anti_Slop
```

Open **index.html** in a recent Microsoft Edge or Chrome browser. Keep the stylesheet and JavaScript files alongside it. The app starts at a blank upload portal and runs offline. There is no package installation, build step, server or API key required.

If you prefer a local HTTP server, run the following from the project root with Python 3 installed, then visit [127.0.0.1 on port 8000](http://127.0.0.1:8000/).

```sh
python -m http.server 8000 --bind 127.0.0.1
```

## Local usage

1. Choose one HTML file and its CSS files, paste source code, or select **NovaBoost** or **StudioFlow**. Use up to 1 MB of input. Matching stylesheet filenames are embedded in link order.
2. Select **Analyze Website**. Expand a finding to see the evidence and inspect the affected element.
3. Choose **Preview only this fix**, **Apply Safe Fixes**, or a redesign mode. Use **Edit brief** to provide context and **Compare directions** to explore alternatives.
4. Check desktop, tablet and phone views. Use the side-by-side view or slider, then review the **Score** and **History** tabs.
5. Select **Approve changes** and **Export**. Use the HTML download for the complete redesign. The CSS download extracts style blocks only. **Get prompt** prepares a brief for future design work.

![The AntiSlop upload portal with file selection and a source code field](docs/screenshots/portal.png)

## Technology and privacy

| Layer | Implementation |
| --- | --- |
| Interface | HTML, CSS and vanilla JavaScript |
| Analysis | DOMParser, CSSOM and computed styles inside sandboxed browser frames |
| Redesign | Deterministic rules, local design systems and iterative validation |
| File handling | Browser File and Blob APIs |
| Tests | Node.js 24 built-ins and a Chromium browser controlled through the DevTools Protocol |

All analysis and prompt generation happen locally. AntiSlop sends no uploaded source to an inference service. Previews disable scripts and restrict external resources. **Only open trusted exports.** Downloaded HTML retains the original scripts, forms and asset references, which can become active outside the preview.

## Modes

| Mode | Scope |
| --- | --- |
| Quick Cleanup | Targets detected gradients, glow, empty ornaments, navigation emoji, generic badges, corner radii, tiny text, decorative motion, overflow and the mobile viewport. |
| Smart Redesign | Adds content, typography, spacing, text contrast, alignment, action hierarchy, icon treatment, color and card changes. |
| Full Transformation | Adds adaptive section spacing, navigation, forms, responsive grids and split layouts for suitable combinations of text and media. |

## Working with a design

**Edit brief** takes a description, audience, personality, conversion goal and a pass limit from one to five. When the headline is unclear, use a factual description suitable for publication. The English-language extractor first looks for a concrete action or offering. It can reuse a hero sentence, page metadata or your supplied wording. The audience and personality guide automatic styling, and goal words help select an existing call to action. No brief is carried over to a new upload.

**Design direction** switches between six systems. Automatic recommendations weigh the brief, headings, metadata, navigation, body text and semantic structure. A general page with weak signals gets a low-confidence fallback. The supported categories are software, shops, portfolios, services, corporate, editorial, dashboard, hospitality and general, with an additional financial dashboard classifier. The styles use locally installed fonts and browser fallbacks.

| Direction | Composition |
| --- | --- |
| Editorial | Georgia display and body text, larger reading measure, ruled index rows |
| Modern Minimal | System sans, balanced columns, open feature grid |
| Premium | Serif display and sans body, generous margins and a two-column gallery |
| Bold | Heavy display type, one saturated focal area and wide project rows |
| Corporate | Structured sections, restrained navigation, bordered service columns |
| Technical | Monospaced headings, compact proportions, data tables and denser grids |

**Compare directions** requests up to three Full Transformation options from the last approved page. The table compares hierarchy, accessibility, consistency, screen fit, word retention and open findings. The recommendation considers your direction, brief and page category before those measures. The preview and approval are separate. An attempt that fails validation or doesn't improve the starting page can be omitted. A strong page can legitimately have no candidates.

**Slider** reveals one version over the other. Drag the divider in Compare to resize the panels on wide screens. Use the device buttons or the size control for 280–2560px and Fit or 50–150% zoom. The expand icon opens a full-window comparison, using browser full screen when supported. Press Escape to leave. The two panels stack on phones.

Open a finding to highlight its element. **Locate** repeats the highlight. A resolved item points to the original preview. **Approve this fix** independently applies a supported rule and leaves the remainder in draft. **Reject this fix** recomputes separable changes from the approved version without the rejected rule. It omits shared layout work that cannot safely be separated. Check the new result. Use **Edit wording** on simple text or **Review source** for nested markup or citations. Inspect saved versions and scoring passes in History.

The prompt dialog can prepare an optional copy-editing brief for ChatGPT. It also exports plain text. It never sends the page or prompt. Review it for sensitive information before sharing it yourself.

## Scoring

A higher quality estimate means stronger measured design. The score is a reproducible heuristic for static pages. It cannot establish originality, truthfulness or usability with real customers.

| Category | Maximum | Measurements |
| --- | ---: | --- |
| Visual hierarchy | 20 | Title emphasis, hierarchy between headings |
| Layout and spacing | 20 | Margins, grouping, clipping and responsive fit |
| Typography | 15 | Size, leading, line length |
| Content clarity | 15 | Descriptive title, distinct detail, useful labels and destinations |
| Color and identity | 10 | Contrast coverage and action distinction |
| Accessibility | 10 | Page structure, control labels and touch size |
| Component consistency | 5 | Typography, geometry and spacing across related elements |
| Motion and clutter | 5 | Visual stability |

Each measure combines two thirds of the mean and one third of the weakest result at 1024, 768 and 390 pixels. The browser rounds each measure to points. For each category, let E be the earned points, M the maximum and W the sum of matched severity weights. The category deducts **round(E × W / (M + W))**. Sum the eight net scores. Each rule counts once. Related gradient, filler, tiny-text and ornament findings share the strongest applicable weight. A deduction can round to zero. The same document is measured again after an edit, regardless of which tool produced it.

The bands are **Needs work** below 55, **Average** at 55–74, **Good** at 75–89 and **Excellent** at 90 or above. The score panel shows measurement limits, rule coverage and confidence. Limitations lower confidence for HTML. CSS alone has a 72-point baseline less direct rule weights and four points per limitation, with no design band. A stylesheet cannot establish content quality, usability or rendered contrast.

## How automatic verification works

Each proposed HTML document is rendered again in sandboxed frames. The engine checks for new findings, control changes, dropped anchor targets, certain changed media and content, increased clipping and overflow. It attempts targeted corrections based on the actual subsequent measurements. A repeated source, lack of further corrections or the pass limit stops it. It keeps the best acceptable measured result, preferring fewer outstanding issues at equal scores. Verifying all responsive states or dynamic behavior is outside its scope.

| Module | Responsibility |
| --- | --- |
| render.js | Import, isolated rendering, downloads |
| context.js | Category signals, confidence, typography and semantic colors |
| analysis.js, metrics.js, rules.js | Computed styles, content checks and score calculation |
| transform.js, composition.js | Targeted fixes and structural layout |
| engine.js | Stylesheet processing, validation and iterative comparison |
| app.js, studio.js | Upload workflow, workspace, brief, comparison and editing |
| samples.js | Two optional input examples |

## Current limitations

- Inputs are limited to 1 MB and about 3,500 elements. Supply rendered HTML for client applications. Script-only shells cannot be analyzed.
- The sandbox allows the parent to read computed styles. Scripts, inline event handlers, navigation, submissions, embedded frames and remote resources are blocked in previews. Data images and data fonts are supported. Upload companion CSS for linked styles. External files, JavaScript-generated UI, authentication, framework hydration and interaction states can change the live result.
- HTML exports retain original scripts, handlers, navigation, forms and asset references. Only open trusted exports outside the sandbox. Keep referenced assets available. Relative URLs in embedded CSS resolve from the HTML location.
- CSS-only analysis examines explicit declarations using the browser CSS parser. It has no rendered DOM. Supply standalone CSS without imports for editing. CSSOM serialization may normalize formatting and remove comments.
- The analyzer samples 1024, 768 and 390 CSS pixels at a fixed measurement height. It checks normal-state styles including visible pseudo-elements. It cannot evaluate every breakpoint, layered background, hover state, shadow root or animation frame. Overrides can affect other widths. Preview zoom adapts to available space.
- Content editing uses English phrases already present in the page. Claims, redundant cards, missing image descriptions and uncertain wording may require manual editing. A citation is a cue for review, never proof that a claim is true.

## Tests and verification

The release was tested with Node.js 24 and Microsoft Edge on Windows. The test scripts use built-in Node modules. Set the `BROWSER_PATH` environment variable to the browser executable if Edge is installed elsewhere or you use a different Chromium installation.

Run these commands in order from the repository root.

```sh
node tests/browser.cjs
node tests/studio.cjs
node qa/check.cjs v3
node tests/gallery.cjs
```

The regression and workspace suites exercise scoring, corrections, history and export. The upload test uses [Chainyard HTML](qa/chainyard.html) and [its stylesheet](qa/paint.css). The last script renders the additional comparison pages. Test output stays under `screenshots/` and `qa/v3/`. The optional `--test-clipboard` flag on the upload test replaces the system clipboard.

The release run passed 39 regression checks and 16 named workspace checks. On the independent Chainyard page, 18 of 20 findings were resolved. Two claims still needed a source. The downloaded HTML matched the approved preview pixel for pixel at both captured widths.

See the [QA report](REPORT.md) and the [recorded browser observations](docs/qa/observations.json). Open the [desktop gallery](docs/qa/desktop-gallery.html) or [mobile gallery](docs/qa/mobile-gallery.html) locally for full-size screenshots.
