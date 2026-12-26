"""Bake one room's light into two textures and export its geometry for js/world.js.

    python bake.py starter|family|senior OUT_DIR [samples] [texture size]
"""
import ctypes, glob, json
import numpy as np
from scene import *
import rooms

k, out = sys.argv[1], sys.argv[2]
SPP = int(sys.argv[3]) if len(sys.argv) > 3 else 28
SIZE = int(sys.argv[4]) if len(sys.argv) > 4 else 2048

# directions the page's camera can look from: faces nobody can see are left out
VIEWS = [Vector((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e)))
         for a in map(math.radians, (-88, -70, -52, -35, -14)) for e in map(math.radians, (8, 25, 50))]


def split(o):
    """Keep the visible faces in o; move the rest to a twin that only casts shadows."""
    twin = o.copy()
    twin.data = o.data.copy()
    bpy.context.scene.collection.objects.link(twin)
    for ob, keep in ((o, True), (twin, False)):
        bm = bmesh.new()
        bm.from_mesh(ob.data)
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if any(f.normal.dot(v) > .02 for v in VIEWS) != keep], context='FACES')
        bm.to_mesh(ob.data)
        bm.free()
    twin.visible_shadow = o.visible_shadow


def select(obs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]


def unwrap(obs):
    select(obs)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0)
    bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.average_islands_scale()
    bpy.ops.uv.pack_islands(rotate=True, margin_method='FRACTION', margin=1.6 / SIZE, shape_method='AABB')
    bpy.ops.object.mode_set(mode='OBJECT')


def oidn(color, albedo):
    """Denoise with the Open Image Denoise library that ships inside bpy."""
    folder = next(p for p in (os.path.join(r, 'bpy', 'lib') for r in sys.path) if os.path.isdir(p))
    L = ctypes.CDLL(sorted(glob.glob(folder + '/libOpenImageDenoise.so*'))[0])
    vp, st = ctypes.c_void_p, ctypes.c_size_t
    L.oidnNewDevice.restype = L.oidnNewFilter.restype = vp
    L.oidnNewDevice.argtypes = [ctypes.c_int]
    L.oidnCommitDevice.argtypes = L.oidnCommitFilter.argtypes = L.oidnExecuteFilter.argtypes = [vp]
    L.oidnNewFilter.argtypes = [vp, ctypes.c_char_p]
    L.oidnSetSharedFilterImage.argtypes = [vp, ctypes.c_char_p, vp, ctypes.c_int, st, st, st, st, st]
    L.oidnSetFilterBool.argtypes = [vp, ctypes.c_char_p, ctypes.c_bool]
    L.oidnGetDeviceError.argtypes = [vp, ctypes.POINTER(ctypes.c_char_p)]
    d = L.oidnNewDevice(1)
    L.oidnCommitDevice(d)
    f = L.oidnNewFilter(d, b'RT')
    h, w = color.shape[:2]
    res = np.zeros_like(color)
    for n, a in ((b'color', color), (b'albedo', albedo), (b'output', res)):
        L.oidnSetSharedFilterImage(f, n, a.ctypes.data, 3, w, h, 0, 0, 0)
    L.oidnSetFilterBool(f, b'hdr', True)
    L.oidnSetFilterBool(f, b'cleanAux', True)
    L.oidnCommitFilter(f)
    L.oidnExecuteFilter(f)
    msg = ctypes.c_char_p()
    if L.oidnGetDeviceError(d, ctypes.byref(msg)):
        raise RuntimeError(msg.value)
    return res


def bake(obs, name):
    """Bake obs into one texture. Copies are merged first: one object bakes far faster than thirty."""
    s = bpy.context.scene
    merged = []
    for lamp in (False, True):
        group = [o for o in obs if o.visible_shadow != lamp]
        if not group:
            continue
        twins = []
        for o in group:
            t = o.copy()
            t.data = o.data.copy()
            s.collection.objects.link(t)
            o.hide_render = True
            twins.append(t)
        select(twins)
        bpy.ops.object.join()
        merged.append(bpy.context.view_layer.objects.active)
    obs = merged
    select(obs)
    got = {}
    for kind, spp in (('albedo', 4), ('light', SPP)):
        img = bpy.data.images.new(f'{name}-{kind}', SIZE, SIZE, float_buffer=True, alpha=True)
        img.colorspace_settings.name = 'Non-Color'
        for m in {m for o in obs for m in o.data.materials}:
            t = m.node_tree
            n = t.nodes.get('bake') or t.nodes.new('ShaderNodeTexImage')
            n.name, n.image = 'bake', img
            t.nodes.active = n
        s.cycles.samples = spp
        if kind == 'albedo':
            bpy.ops.object.bake(type='DIFFUSE', pass_filter={'COLOR'}, margin=3, margin_type='EXTEND')
        else:
            bpy.ops.object.bake(type='COMBINED', pass_filter={'DIRECT', 'INDIRECT', 'DIFFUSE', 'EMIT'}, margin=3, margin_type='EXTEND')
        a = np.empty(SIZE * SIZE * 4, np.float32)
        img.pixels.foreach_get(a)
        got[kind] = np.ascontiguousarray(a.reshape(SIZE, SIZE, 4)[::-1, :, :3])
    c = oidn(got['light'], np.clip(got['albedo'], 0, 1))
    # surfaces hidden under furniture are never pitch black: they show while modules swap
    c = np.maximum(c, np.clip(got['albedo'], 0, 1) * (.16 if k == 'senior' else .34))
    # display curve: straight up to .8, soft shoulder above, slightly richer colour
    y = c @ np.array([.2126, .7152, .0722], np.float32)
    c = np.maximum(y[..., None] + (c - y[..., None]) * 1.1, 0) * 1.08
    c = np.where(c > .8, .8 + .2 * (1 - np.exp(-(c - .8) / .2)), c)
    c = np.where(c <= .0031308, c * 12.92, 1.055 * np.power(np.maximum(c, 1e-6), 1 / 2.4) - .055)
    # spread edge colours into the unused background so filtering never picks up black
    hole = got['albedo'].max(2) < 1e-4
    for _ in range(12):
        near = np.zeros_like(c)
        hits = np.zeros(hole.shape, np.float32)
        for ax, by in ((0, 1), (0, -1), (1, 1), (1, -1)):
            ok = ~np.roll(hole, by, ax)
            near += np.roll(c, by, ax) * ok[..., None]
            hits += ok
        fill = hole & (hits > 0)
        c[fill] = near[fill] / hits[fill][:, None]
        hole &= ~fill
    from PIL import Image
    Image.fromarray((np.clip(c, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{out}/{name}.webp', quality=86, method=6)


def geometry(o):
    """Triangles with shared corners merged: position in mm, uv as 16-bit fractions."""
    me = o.data
    me.calc_loop_triangles()
    uv = np.empty(len(me.loops) * 2, np.float32)
    me.uv_layers.active.data.foreach_get('uv', uv)
    co = np.empty(len(me.vertices) * 3, np.float32)
    me.vertices.foreach_get('co', co)
    vi = np.empty(len(me.loops), np.int32)
    me.loops.foreach_get('vertex_index', vi)
    tri = np.empty(len(me.loop_triangles) * 3, np.int32)
    me.loop_triangles.foreach_get('loops', tri)
    p = co.reshape(-1, 3)[vi]
    p = np.stack([p[:, 0], p[:, 2], -p[:, 1]], 1)            # z-up to y-up
    pos = np.round(p * 1000).astype(np.int16)
    tex = np.round(np.clip(uv.reshape(-1, 2), 0, 1) * 65535).astype(np.uint16)
    key = np.concatenate([pos.astype(np.int32), tex.astype(np.int32)], 1)
    _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
    return pos[first], tex[first], inv.reshape(-1)[tri].astype(np.uint16 if len(first) < 65536 else np.uint32)


reset()
mood(k)
sh = place([rooms.shell(k)])
parts = place(rooms.STAGES[k]())
for o in sh + parts:
    split(o)
FULL = SIZE
for name, obs in (('shell', sh), ('things', parts)):
    SIZE = FULL * 3 // 4 if name == 'shell' else FULL
    unwrap(obs)
    bake(obs, f'{k}-{name}')
    blob, index = b'', []
    for o in obs:
        pos, tex, idx = geometry(o)
        assert idx.dtype == np.uint16, o.name
        idx = np.pad(idx, (0, len(idx) % 2))
        index.append(dict(n=o.name, v=len(pos), i=len(idx), at=len(blob)))
        blob += np.pad(pos, ((0, len(pos) % 2), (0, 0))).tobytes() + tex.tobytes() + idx.tobytes()
        blob += b'\0' * (-len(blob) % 4)
    open(f'{out}/{k}-{name}.bin', 'wb').write(blob)
    json.dump(index, open(f'{out}/{k}-{name}.json', 'w'))
    print(k, name, len(blob), sum(d['v'] for d in index), flush=True)
