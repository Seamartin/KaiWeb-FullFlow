# KaiWeb-FullFlow
Kai Web Flow (Cost books, VS review, Scope edit & review, and Markets).

Shareable copy: https://claude.ai/artifact/EJFBTAvcDLxq71YrC2YJLo (republish it from `dist/` after changes).

Screen gallery: https://claude.ai/artifact/6dXkwQdhvSgEactGN7TZu2 (slug 2d976c8d-93f4-4e2a-84fe-2465fcb49b19, from `dist/screens/`) — every screen of the flow, grouped by phase and step, with the words on each screen and a wording index. Regenerate with `python3 -I tools/screens.py` after every build.

## Kai · Shop with Kai full-flow prototype — source

The prototype you open is still one file: `dist/KaiWeb_FullFlow_Prototype.html`.
It's built from the files in `src/`, one area per folder.

```
python3 tools/build.py          # src/ → dist/ (about a second)
python3 -I tools/qa/preview.py  # open each area on its own, report errors
python3 -I tools/qa/autowalk.py # click the yellow ring through all 18 demo steps
```

A line `@@include <path>` in a src file is replaced by that file when building.
Edit the src files directly; there are no patch layers any more.

## Where things live

| Folder | What's in it |
|---|---|
| `src/index.html` | The outer page: just the order everything is assembled in |
| `src/shell/` | Black bar and tabs (`nav-tabs.js`), left nav and page switching (`pages-router.js`), stages and roles, how pages are loaded into frames (`frame-boot.js`), shell styles and markup |
| `src/shared/fonts.html` | Maxeville + Circular XX, embedded (large; don't open) |
| `src/job/` | The job page: Scope, task detail, Media, Models, Documents, Overview |
| `src/job/js/` | Job page logic, numbered in load order (data → sidebar → video to scope → … → init → AI scoping) |
| `src/job/css/` | Job page styles, by area |
| `src/job/focus-link.js` | Group focus + link (hover bar, scroll both panes to the group) |
| `src/job/flow-modules.js` | Demo modules on the job: review list, Apply cost book, Cost setup, bids, pane titles + tools sheet |
| `src/vs/` | Video to Scope: the capture panel and the bridge the walkthrough comes through |
| `src/costbooks/` | Cost books page: library, new-book drawer, Review, Pricing, Shop, Overview |
| `src/markets/` | Markets page and map |
| `src/demo/` | Demo nav: steps + actions + modals + bid page + contractor portal (`flow-steps-actions.js`), the yellow ring (`ring.js`), step 2's walkthrough driver |

`dist/preview/` holds the cost books, markets and job pages on their own, for quick checks.
They open in their default demo state; the full flow only runs in the main file.

## Rules

- `tools/qa/autowalk.py` must reach the last step with no errors before a build goes to Christine.
- **Update both.** Every change: `tools/build.py` → `tools/qa/autowalk.py` → `tools/screens.py`, then republish the prototype and the screen gallery.
- Inside `job/`, `costbooks/` and `markets/` pages, a closing script tag is written `<\/script>` (they live inside a template).
