"""Wrap baked rooms as scripts (they also load when the page is opened from disk). python pack.py BAKED_DIR ../js/world"""
import base64, json, sys, os

src, out = sys.argv[1:3]
b64 = lambda f: base64.b64encode(open(os.path.join(src, f), 'rb').read()).decode()
pic = lambda f: 'data:image/webp;base64,' + b64(f)


def write(name, data):
    path = os.path.join(out, name + '.js')
    open(path, 'w').write(f'TAYA_WORLD.load({json.dumps(name)},{json.dumps(data, separators=(",", ":"))});\n')
    print(path, os.path.getsize(path) // 1024, 'KB')


for k in ('starter', 'family', 'senior'):
    geo = lambda n: dict(parts=json.load(open(os.path.join(src, f'{k}-{n}.json'))), geo=b64(f'{k}-{n}.bin'))
    write(k, dict(**geo('things'), shell=geo('shell'), wall=pic(f'{k}-shell.webp'), things=pic(f'{k}-things.webp')))
