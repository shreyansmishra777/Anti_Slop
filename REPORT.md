# AntiSlop 3.0 · QA and change report

13 December 2026 · Microsoft Edge 159.0.4402.55 on Windows · Local execution only

[Open the upload portal](index.html) · [Desktop comparisons](docs/qa/desktop-gallery.html) · [Mobile comparisons](docs/qa/mobile-gallery.html) · [Recorded observations](docs/qa/observations.json) · [Gallery results](docs/qa/results.json)

## Findings and decisions

The previous percentage deduction could reach 100% when many rules matched, even with substantial earned credit. The same design symptom could also incur multiple costs and each limitation subtracted four additional points. The new eight-category calculation caps the effect of each rule within its category and combines related symptoms. A score of zero is possible with no measurable strengths. A design direction, a draft or a click earns no points by itself. The rubric is documented in [README.md](README.md).

The old transform stopped after one layout pass and at most one contrast repair. It could introduce a new accent through default link colors, inherited text or an original highly specific selector. Exact RGB comparisons counted shades as unrelated accents. The audit now groups nearby hues, recognizes semantic colors, reads computed fills and variables, and reevaluates an actual document for each pass. Responsive layout overrides use a priority layer, with conflicting inline layout properties released where the grid takes over. Slot-specific fixes use inline priority when appropriate.

The old extractor depended on a narrow opening phrase. Unsupported endorsements and statistics were still visible because no verified source was provided. Full Transformation now uses page text, a supplied description, local link targets and conservative edits. Content that cannot be substantiated remains open. The quality estimate cannot certify a claim.

## Execution record

| Stage | Tests and results |
| --- | --- |
| 1 · Scoring and fixes | Initially failed isolated hype, action hierarchy, the history test's rule ordering assumption and tier calibration. Fixed short-copy and control measurements and selected the intended finding by name. Rechecked the independently calculated score and all 39 tests. Identical content at different visual quality scored 74, 85 and 95. |
| 2 · Context and tokens | The initial shop and software classifications failed. Added action and introduction signals. All nine category checks and six distinct computed heading styles passed. |
| 3 · Reconstruction | The first mobile run found a paragraph 550px wide on a 390px viewport. Constrained the measure to the container. Repeat and fit checks passed. Confirmed a missing product description was not invented and a supplied description could replace a generic headline. |
| 4 · Self-correction | A test page started at 45. An attempted 76 introduced low contrast and was rejected. The corrected 80 was retained. A one-pass limit stopped after the rejected attempt. The hidden-control probe was rejected. Repeat output was identical. |
| 5 · Workspace | 16 named checks passed in tests/studio.cjs. Verified three candidates, selection, style changes, resizing, slider, zoom, expanded layout, highlighting, approval, rejection, visual history, undo, brief, copy edit and prompt. Additional assertions covered all six rendered systems, an unwrapped introduction, unchanged good design, real brand and status colors, numeric content, appropriate Inter use and bounded repeat deductions. |
| Final QA | 39 regression tests passed and 0 failed. The 11 gallery pages passed classification where applicable, fit, no new rules and repeat-output checks. The separate two-file Chainyard audit passed its browser and export checks. Visual review caught the missing fabric image despite a score increase. Protecting CSS artwork fixed it at all three widths. A Quick Cleanup retry now corrects increased evidence under an already open palette rule. |

## Independent 20-pattern page

[Original HTML](qa/chainyard.html) and [separate CSS](qa/paint.css) were loaded through the file picker. Original downloads matched their input hashes. [Workspace](docs/qa/workspace.png)

| Screen | Before | Full Transformation | Export | Different pixels |
| --- | --- | --- | --- | ---: |
| 1024px | [Original](docs/qa/desktop-before.png) | [Preview](docs/qa/desktop-after.png) | [Download](docs/qa/desktop-export.png) | 0 of 1,319,936 |
| 390px | [Original](docs/qa/mobile-before.png) | [Preview](docs/qa/mobile-after.png) | [Download](docs/qa/mobile-export.png) | 0 of 813,930 |

Quick Cleanup went from 50 to 72. Smart Redesign reached 84. Full Transformation reached 85. Reimporting the downloaded page returned 85 and no new draft. CSS replay also matched at both captured sizes. This compares CSS extracted from the HTML and linked back to that same transformed HTML, which still has inline styles. The live export preserved eight anchor targets and submitted the required bicycle model to the local GET form. The standalone CSS fixes were tested separately.

| Principle | Detected | Visual result | Evidence and remaining work |
| --- | --- | --- | --- |
| 1. Purple gradients | Yes | Pass | Pitch, statistics, quote and controls have solid surfaces. |
| 2. Gradient lettering | Yes | Pass | The headline has opaque, readable ink. |
| 3. Glow | Yes | Pass | The buttons and service blocks no longer have luminous halos. |
| 4. Decorative blobs | Yes | Pass | The desktop blur and phone pseudo-element become fine section rules. |
| 5. Navigation emoji | Yes | Pass | Repairs and Visit us retain their words and destinations. |
| 6. Promotional badge | Yes | Pass | The empty future announcement is removed. |
| 7. Specific headline | Yes | Pass | “Book a bicycle repair in Patia” comes from the opening paragraph. |
| 8. Hype | Yes | Pass | The modifiers disappear. The supporting line uses the existing repair names. |
| 9. Excessive centering | Yes | Pass | Left-aligned copy and asymmetric introduction, stacked on a phone. |
| 10. Main action | Yes | Pass | Book a repair is filled. Browse repairs and See prices remain usable links. |
| 11. Unverified testimonial | Yes | **Unresolved** | The unattributed quote remains visible. Obtain permission and a source. |
| 12. Four-point spacing | Yes | Pass | The fixture scan found no off-grid gaps, padding or margins in the sampled range. |
| 13. Repeated pill corners | Yes | Pass | The primary has small corners and the service list has rules. |
| 14. Typography | Yes | Pass | Display weight, heading scale and reading text now use a coordinated hierarchy. |
| 15. Unsupported statistics | Yes | **Unresolved** | The smaller strip follows the repair list. All three figures still require verification. |
| 16. Tiny uppercase copy | Yes | Pass | The workshop label is 14px. Its source was already uppercase. |
| 17. Icon boxes | Yes | Pass | Three unboxed symbols remain. |
| 18. Meaningless descriptions | Yes | Pass | Each description uses the corresponding linked rate. The same prices also remain in the rates section. |
| 19. Bouncing | Yes | Pass | The repeated actions were stationary. No continuing animation in the revised page. |
| 20. Competing accents | Yes | Pass | One blue family is used for primary actions and service details. |

## Other rendered websites

The nine new cases share deliberately noisy starting CSS and varied copy and semantics so comparisons between directions are easier. They are supplemented by the existing structurally different product, portfolio, service, finance and delivery fixtures. One original and one redesigned page are shown at each width.

| Page | Direction | Score | Desktop | Mobile |
| --- | --- | ---: | --- | --- |
| Hospitality | Premium | 62 → 82 | [Before](docs/qa/Hospitality-desktop-before.png) · [After](docs/qa/Hospitality-desktop-after.png) | [Before](docs/qa/Hospitality-mobile-before.png) · [After](docs/qa/Hospitality-mobile-after.png) |
| Editorial | Editorial | 63 → 82 | [Before](docs/qa/Editorial-desktop-before.png) · [After](docs/qa/Editorial-desktop-after.png) | [Before](docs/qa/Editorial-mobile-before.png) · [After](docs/qa/Editorial-mobile-after.png) |
| Corporate | Corporate | 62 → 83 | [Before](docs/qa/Corporate-desktop-before.png) · [After](docs/qa/Corporate-desktop-after.png) | [Before](docs/qa/Corporate-mobile-before.png) · [After](docs/qa/Corporate-mobile-after.png) |
| Dashboard | Technical | 61 → 77 | [Before](docs/qa/Dashboard-desktop-before.png) · [After](docs/qa/Dashboard-desktop-after.png) | [Before](docs/qa/Dashboard-mobile-before.png) · [After](docs/qa/Dashboard-mobile-after.png) |
| Services | Corporate | 58 → 85 | [Before](docs/qa/Services-desktop-before.png) · [After](docs/qa/Services-desktop-after.png) | [Before](docs/qa/Services-mobile-before.png) · [After](docs/qa/Services-mobile-after.png) |
| Software | Modern Minimal | 57 → 85 | [Before](docs/qa/Software-desktop-before.png) · [After](docs/qa/Software-desktop-after.png) | [Before](docs/qa/Software-mobile-before.png) · [After](docs/qa/Software-mobile-after.png) |
| Shop | Premium | 57 → 82 | [Before](docs/qa/Shop-desktop-before.png) · [After](docs/qa/Shop-desktop-after.png) | [Before](docs/qa/Shop-mobile-before.png) · [After](docs/qa/Shop-mobile-after.png) |
| Portfolio | Bold | 63 → 86 | [Before](docs/qa/Portfolio-desktop-before.png) · [After](docs/qa/Portfolio-desktop-after.png) | [Before](docs/qa/Portfolio-mobile-before.png) · [After](docs/qa/Portfolio-mobile-after.png) |
| General | Modern Minimal | 61 → 83 | [Before](docs/qa/General-desktop-before.png) · [After](docs/qa/General-desktop-after.png) | [Before](docs/qa/General-mobile-before.png) · [After](docs/qa/General-mobile-after.png) |
| Product | Premium | 63 → 85 | [Before](docs/qa/Product-desktop-before.png) · [After](docs/qa/Product-desktop-after.png) | [Before](docs/qa/Product-mobile-before.png) · [After](docs/qa/Product-mobile-after.png) |
| Quiet | Unchanged | 88 → 88 | [Before](docs/qa/Quiet-desktop-before.png) · [After](docs/qa/Quiet-desktop-after.png) | [Before](docs/qa/Quiet-mobile-before.png) · [After](docs/qa/Quiet-mobile-after.png) |

## Limitations

- Headless Edge screenshots were visually inspected. These are emulated widths. Safari, Firefox, physical phones, screen readers and OS-level full-screen behavior remain unverified. The system clipboard test was skipped to preserve the existing clipboard. Prompt generation was verified.
- The dashboard fixture intentionally retains its input words. Its heading about revenue may not fit the surrounding water-usage copy. No automatic rule can validate the relationship reliably. Some pages share a similar two-column composition when their input structure is alike.
- No service verifies numerical or testimonial claims. English extraction and word retention are proxies. A human must review claims, business wording, content hierarchy and brand fit. The gallery does not establish real-world calibration.
- Browser isolation tests covered disabled scripts, inline events, refresh, link navigation and form behavior in a static preview. This is not a penetration test. Exported original scripts can run outside the sandbox. Authenticated flows, remote assets and deployed behavior were not tested. No deployment took place.
- Screenshot parity was measured pixel by pixel on the independent Chainyard export. Other browser fixtures used rendered text, computed-style and control comparisons. Visual quality cannot be inferred from pixel equality alone.
