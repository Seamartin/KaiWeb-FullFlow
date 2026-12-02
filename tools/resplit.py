"""Cut one src file into parts; the file becomes a list of @@include lines."""
import os, sys
SRC = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'src')
def resplit(path, cuts, names, folder):
    L = open(os.path.join(SRC, path), encoding='utf-8', newline='').read().splitlines(keepends=True)
    pts = [1] + cuts + [len(L) + 1]; assert len(names) == len(pts) - 1
    idx = []
    for nm, a, b in zip(names, pts, pts[1:]):
        p = f'{folder}/{nm}'; os.makedirs(os.path.join(SRC, folder), exist_ok=True)
        open(os.path.join(SRC, p), 'w', encoding='utf-8', newline='').write(''.join(L[a-1:b-1])); idx.append(f'@@include {p}\n')
    open(os.path.join(SRC, path), 'w', encoding='utf-8', newline='').write(''.join(idx))
resplit('job/panel.css', [80, 644, 1770, 1919, 3242, 5477, 10412, 11409, 12377, 13511, 14303, 15586],
  ['01-base-tokens.css', '02-app-shell.css', '03-sidebar.css', '04-work-surface.css', '05-shop-tasks.css', '06-progress-timeline.css',
   '07-video-to-scope-media.css', '08-documents-print.css', '09-activity.css', '10-measurements-models.css', '11-video-tools.css',
   '12-light-panel-player.css', '13-ai-scoping-crawl.css'], 'job/css')
print('ok')
