"""Build the prototype from src/.
  python3 tools/build.py            -> dist/KaiWeb_FullFlow_Prototype.html
                                       dist/preview/costbooks.html, markets.html, job-panel.html
A line `@@include <path>` (path from src/) is replaced by that file, recursively."""
import os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC, DIST = os.path.join(ROOT, 'src'), os.path.join(ROOT, 'dist')
INC = re.compile(r'^@@include (\S+)\n?$')

def expand(path, seen=()):
    assert path not in seen, 'include loop: ' + ' > '.join(seen + (path,))
    out = []
    for ln in open(os.path.join(SRC, path), encoding='utf-8', newline='').read().splitlines(keepends=True):
        m = INC.match(ln)
        out.append(expand(m.group(1), seen + (path,)) if m else ln)
    return ''.join(out)

def unwrap(tpl):
    """A srcdoc template as a page you can open on its own."""
    t = re.sub(r'^<script type="text/html" id="[^"]+">\n?', '', tpl)
    t = re.sub(r'</script>\n?$', '', t)
    return t.replace('<\\/script>', '</script>').replace('<\\script>', '<script>')

def main():
    os.makedirs(os.path.join(DIST, 'preview'), exist_ok=True)
    html = expand('index.html')
    out = os.path.join(DIST, 'KaiWeb_FullFlow_Prototype.html')
    open(out, 'w', encoding='utf-8', newline='').write(html)
    fonts = expand('shared/fonts.html')
    for name, part in [('costbooks', 'costbooks/page.html'), ('markets', 'markets/page.html'), ('job-panel', 'job/panel.html')]:
        page = unwrap(expand(part)).replace('</head>', fonts + '</head>', 1)
        open(os.path.join(DIST, 'preview', name + '.html'), 'w', encoding='utf-8', newline='').write(page)
    print(f'built {out} ({len(html.encode())/1e6:.1f} MB)')

if __name__ == '__main__':
    main()
