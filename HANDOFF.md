# Handoff · Shop with Kai full-flow prototype

Read this first in a new session. It's the context behind the files: what this prototype is, the decisions Christine made, and where we stopped. `README.md` covers how the files are laid out and how to build.

## What it is

One HTML file that walks the whole "Shop with Kai" journey end to end, for demos. It combined three earlier files:
- the Kai web project prototype (the job page, which is the base);
- the Pricebooks and Markets pages from KaiWeb_Prototype.html;
- the Video to Scope walkthrough and crawl.

**The demo nav** (black strip at the very top) has two dropdowns: **Step** (1–18) and **Viewing as** (Admin, Manager, Contractor). A pulsing yellow ring marks the next thing to click. The steps live only in that dropdown; there's no stepper in the app.

## Vocabulary and model (decided — don't change without asking)

- **Naming:** "Cost book", never "pricebook" or "price book". They're the same thing.
- **Price sources:** Fixed price, Fixed material budget, Allowance at cost, Bid, Document.
- **One job:** the whole demo runs on 3484 South Main Street, Wilmington, NC 28401.
- **Roles:** Admin, Manager, Contractor. There is no Field agent: the walkthrough arrives through Video to Scope captures, with no upload, and the manager reviews it.
- **The Kai cost book:**
  - Every new org starts with one Kai cost book: all tasks, no prices, no labor. It has no market until the admin sets one.
  - A market is a city (required); typing a known city fills its state and zip codes. Nationwide and regions were tried and set aside for now.
  - The admin opens the Kai cost book, uploads their files into it, sets the market and job type, and renames it. In the demo it becomes **Wilmington · Acquisition**. Prices come from their files.
  - No cost book is created mid-job, and there's no separate "apply" step: the book is confirmed when the walkthrough arrives (step 2).
  - At the end, after the scope is approved, a prompt offers to update the cost book or save the job's prices as a new one.
- **Pricing tab:** exists only in the cost book. Per-task cost setup lives in the task detail on the job.
- **Three separate reviews — never merge them:**
  1. Kai's ✦ suggestions on the scope.
  2. The manager's scope review.
  3. The cost book Review (after uploading files).
- **Cost book Review:** one page, styled as rows with a round badge, bold title, one line of detail and an outlined uppercase button.
  - Sections in order: trades needing a default contractor; products needing a pick; lines from your files that need a task (Kai's guess and no match together, one section); prices that differ between your files.
  - Then info rows, including "N lines matched to Kai tasks" with a View button.
  - Matching is **not** a separate first step.
  - Each section opens as cards, one decision at a time (TurboTax-like): "N of M decided" with a progress bar, Previous/Next, dots per decision. Deciding moves to the next open card; a finished section flows into the next section; "← All of Review" returns to the list.
- **Bids, approval and sending:** the contractor's bid response is a standalone web page with no login. The manager approves. "Send" replaces "Hand off".
- **Not built:**
  - Shop: a placeholder ("Quinn's file").
  - Change orders.
  - Step 17 of the original flow (scope changes after sending).
- **Blank Kai cost book:** no "Needs your attention" list. Its setup checklist shows nothing as Ready (Shop and Non-standard included).

## The 14 demo steps

1. Make the Kai cost book yours (Admin): upload files, then one Review covers contractors per trade, default products, which task is Bid (countertops → Stone Bros), task matches and price conflicts; then Publish.
2. Walkthrough comes in: a modal confirms the cost book (Wilmington · Acquisition, matched by market + job type) before the suggestions, so they arrive priced.
3. Edit the draft scope: prices live on each task from the book. The old "Needs review" list (job type, no match, room, quantity) is gone; those belong in step 2's suggestions (not built yet).
4. Shop: Quinn's file. Shown as a step and skipped. Products start from the book's defaults; shopping from a mood board comes later.
5. Send bid request: the task shows only a Bid card (no cost fields on the job).
6. Respond to the bid (Contractor): web page on the grid background; who's asking (name, role, email, phone); walkthrough video, photo and floor plan; labor + material left blank for the contractor (no org-picked product); the task's budget is shown above them; upload the bid file.
7. Approve the bid: Approve or Decline (then send to another contractor). The bid file opens in Documents under "Bids".
8. Approve the scope: the index's pattern — Approve on the JOB row in the navigator (or per group/task), then the toolbar's Approve scope.
9. Send to contractors
10. Update the cost book: opens the approved scope so the manager can look it over; Save as cost book then offers Update or Save as new.
11. Accept the terms (Contractor)
12. Shop the allowance & check out (Contractor; they're the ones buying): Quinn's file placeholder + Check out.
13. Do the work
14. Close out

Approve the overage was removed (shopping, overage included, is Quinn's file).

The ring-following test runs through to step 13 (Do the work). In code, steps are referred to by id (`N.award`, `KN.shop`), not number.

**Where the cost book attaches:** at job creation, automatically, by market + job type (outside this prototype). No book for the market → the Kai cost book (no market, no prices); more than one → asked once at job creation. The job's Overview shows the cost book next to Market; it isn't repeated on the Scope tab.

## Navigation (decided)

- **Black bar:** holds the work tabs in this order: Overview, Scope, Shop, Media, Models, Documents. The stepper and the bell were removed.
- **Right side of the bar:** "Your turn" and "Handoff" are shown but not wired. "Review order" (cart icon) is hidden until shopping exists (step 6 onward).
- **Each pane's title row:** names its tab, uppercase and styled like the left panel's JOB label. A sliders icon on the right opens that tab's tools in a side sheet.
- **Narrow screens:** tabs stack, with the checkbox above the name.
- **Group focus and link:**
  - Hovering a group bar turns it dark yellow `#FDFF86` (the Handoff button color) and underlines the name.
  - Clicking the bar focuses every open pane on that group; selected is light yellow `#FDFDD6`.
  - Clicking the name acts as a filter to that group in Scope.
  - Group bars show sqft rollups.

## Sizing targets (from Christine)

| Font size | Min app width | Min tab width |
|---|---|---|
| Small | 1024 | 410 |
| Medium | 1218 | 488 |
| Large | 1448 | 580 |

"App" means KaiNav plus 2 tabs. Trade width for a little more vertical scrolling.

**Open:** at 1024 with two tabs, each pane is only ~300px because the left panel is 420px. Two options were proposed, with no answer yet:
1. Auto-collapse the left panel when two tabs are open.
2. Narrow the left panel to ~200px.

## Open questions / placeholders

- The sizing question above.
- Shopping from a mood board on the job (planned; Quinn's file covers Shop for now).
- Placeholders to swap for real data when Christine has it: group IDs and descriptions, review items, bid numbers, suppliers, zip codes.

## Working agreements

- **The deliverable** is the single built file, `dist/KaiWeb_FullFlow_Prototype.html`. Edit `src/`, run `tools/build.py`, then run `tools/qa/autowalk.py` (no errors, reaches the last step) before sending.
- **Two deliverables, always in step.** Christine also uses the screen gallery (`dist/screens/`, made by `tools/screens.py`) to compare wording and consistency. After any change, regenerate it and republish both artifacts.
- **Change only what was asked.** If Christine says revert, revert exactly.
- **The three source prototypes** were never edited. This repo is the only copy of the combined work.
- **The old patch scripts** that built the file before it was split into `src/` live in `archive/` locally. They aren't needed.
