#!/usr/bin/env python3
"""把 src/ 裡的檔案合併成最外層的 index.html（單一檔案，可直接放上 GitHub Pages）。
用法：python3 tools/build.py
"""
import os, re
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rd = lambda p: open(os.path.join(root, p), encoding='utf8').read()
html = rd('src/template.html')
parts = {
    'PEERJS': re.sub(r'//# sourceMappingURL=.*', '', rd('src/vendor/peerjs.min.js')),
    'ENGINE': rd('src/engine.js'),
    'UI': rd('src/ui.js'),
}
for name, src in parts.items():
    assert '</script' not in src.lower(), name
    html = html.replace('/*%s*/' % name, src)
open(os.path.join(root, 'index.html'), 'w', encoding='utf8').write(html)
print('index.html 已產生，共', len(html), '字元')
