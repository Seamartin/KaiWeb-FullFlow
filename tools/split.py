"""One-time: split the built prototype (ref.html) into src/ files.
Every file is a run of whole lines; where a child file was cut out, the
parent keeps one line `@@include <path>`. build.py puts them back."""
import os, sys, shutil
REF, SRC = sys.argv[1], sys.argv[2]
L = open(REF, encoding='utf-8').read().splitlines(keepends=True)
N = len(L)
line = lambda n: L[n - 1]

def close_of(open_n, tag):
    """First line after open_n that closes the block (script inside a srcdoc
    template closes as <\\/script>)."""
    ends = ('</script>', '<\\/script>') if tag == 'script' else ('</style>',)
    for n in range(open_n + 1, N + 1):
        s = line(n).strip()
        if any(s.startswith(e) for e in ends):
            return n
    raise SystemExit(f'no close for {open_n}')

def body(open_n, tag='script'):
    """Lines strictly inside a <script>/<style> whose open tag is alone on its line."""
    o = line(open_n).strip()
    assert o in ('<script>', '<\\script>', '<style>'), (open_n, o[:40])
    return open_n + 1, close_of(open_n, tag) - 1

def whole(open_n, tag='script'):
    return open_n, close_of(open_n, tag)

def chunks(start, end, cuts, names, folder):
    """Split [start,end] at the cut lines into named files."""
    pts = [start] + cuts + [end + 1]
    assert len(names) == len(pts) - 1, (folder, len(names), len(pts) - 1)
    return [(f'{folder}/{nm}', a, b - 1, []) for nm, a, b in zip(names, pts, pts[1:])]

PANEL_JS = chunks(*body(18724), [19049, 19686, 20528, 22118, 25536, 25996, 26649, 27958, 28791, 29287, 29698, 31018,
                                  33233, 34342, 35458, 36966, 39966, 41658, 44014, 47266, 48704, 49157, 51118, 51429, 51912, 52504, 53248],
  ['01-data.js', '02-modes.js', '03-state-attention.js', '04-sidebar-task-rows.js', '05-video-to-scope.js',
   '06-work-nav-selection.js', '07-approval-decisions.js', '08-task-edit-products.js', '09-drawer-notes.js',
   '10-work-surface-media.js', '11-shop.js', '12-overview-contractors.js', '13-task-detail-cart.js',
   '14-media-pano-reel.js', '15-floorplan-models.js', '16-tab-tools-activity.js', '17-scope-rows-photos.js',
   '18-scope-overview-notes.js', '19-documents-change-orders-pos.js', '20-copies-artifact.js',
   '21-room-meta-fullsize-video.js', '22-render-toast-resize.js', '23-video-upload.js', '24-init.js',
   '25-crawl-virtual-scoping.js', '26-progress-walk.js', '27-ai-scoping-chat.js', '28-ai-suggestions-threads.js'], 'job/js')

def tpl(path, a, b, kids):
    return (path, a, b, kids)

CB_MAIN = chunks(*body(59013), [59214, 59280, 59561, 59571, 59724, 59895, 59944, 60191, 60636],
  ['template-data.js', 'views.js', 'templates-page.js', 'book-shell.js', 'reading-files.js', 'review.js',
   'demo-approved-scope.js', 'shop.js', 'book-overview.js', 'wire-up.js'], 'costbooks/js')

SPEC = ('index.html', 1, N, [
  ('shell/head-styles.html', 9, 577, []),
  ('shared/fonts.html', 578, 585, []),
  ('shell/head-styles-extra.html', 586, 725, []),
  ('shell/body.html', 728, 911, []),
  ('vs/capture-panel.html', 912, 1847, []),
  ('job/panel.html', 1849, 55071, [
    ('job/panel.css', *body(1859, 'style'), []),
    ('job/markup.html', 18514, 18723, []),
    *PANEL_JS,
    ('job/focus-link.js', *body(54750), []),
    ('job/flow-modules.js', *body(54820), []),
  ]),
  ('shell/frame-boot.js', *body(55073), []),
  ('shell/stages-roles.js', *body(55137), []),
  ('vs/crawl-bridge.js', *body(56606), []),
  ('costbooks/page.html', 56627, 60723, [
    ('costbooks/styles.css', *body(56635, 'style'), []),
    ('costbooks/markup.html', 58134, 58384, []),
    ('costbooks/js/rail-open.js', *body(58385), []),
    ('costbooks/js/data-library-drawer.js', *body(58414), []),
    *CB_MAIN,
    ('costbooks/js/nav-rail.js', *body(60645), []),
    ('costbooks/dropdowns.html', *whole(60657), []),
  ]),
  ('markets/page.html', 60724, 62045, [
    ('markets/styles.css', *body(60732, 'style'), []),
    ('markets/markup.html', 61136, 61294, []),
    ('markets/js/rail-open.js', *body(61295), []),
    ('markets/js/map-data-and-page.js', *body(61324), []),
    ('markets/js/nav-rail.js', *body(61967), []),
    ('markets/dropdowns.html', *whole(61979), []),
  ]),
  ('shell/pages-router.js', *body(62047), []),
  ('demo/walkthrough-driver.js', *body(62084), []),
  *chunks(*body(62120), [62491], ['flow-steps-actions.js', 'ring.js'], 'demo'),
  ('shell/nav-tabs.js', *body(62604), []),
])

if os.path.exists(SRC): shutil.rmtree(SRC)
def emit(node):
    path, a, b, kids = node
    kids = sorted(kids, key=lambda k: k[1])
    out, n = [], a
    for k in kids:
        assert a <= k[1] <= k[2] <= b and k[1] >= n, (path, k[0], k[1], k[2], n)
        out += L[n - 1:k[1] - 1]; out.append(f'@@include {k[0]}\n'); n = k[2] + 1
        emit(k)
    out += L[n - 1:b]
    full = os.path.join(SRC, path); os.makedirs(os.path.dirname(full), exist_ok=True)
    open(full, 'w', encoding='utf-8', newline='').write(''.join(out))
emit(SPEC)
print('split ok')
