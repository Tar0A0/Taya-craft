"""Small modelling kit for the TAYACRAFT rooms (Blender / bpy 5.x). Units are metres, z is up."""
import math
import bpy
import bmesh
from mathutils import Matrix, Vector, Euler

MATS = {}
FINE = [1]      # sphere detail of residents: 1 in the rooms, 3 in close-ups


def lin(h):
    h = h.lstrip('#')
    h = h if len(h) == 6 else ''.join(c * 2 for c in h)
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c] + [1]


def mat(color, glow=0, rough=0.62, metal=0, coat=0):
    key = (color, glow, rough, metal, coat)
    if key in MATS:
        return MATS[key]
    m = bpy.data.materials.new(f'{color}-{glow}')
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = lin(color)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = coat
    if glow:
        b.inputs['Emission Color'].default_value = lin(color)
        b.inputs['Emission Strength'].default_value = glow
    MATS[key] = m
    return m


class Part:
    """One pop-in object: many primitives merged into a single mesh."""

    def __init__(self, name, at=(0, 0, 0), turn=0):
        self.name, self.bm, self.mats = name, bmesh.new(), []
        self.base = Matrix.Translation(at) @ Matrix.Rotation(math.radians(turn), 4, 'Z')

    def _add(self, tmp, m, matrix):
        tmp.transform(self.base @ matrix)
        me = bpy.data.meshes.new('tmp')
        tmp.to_mesh(me)
        tmp.free()
        if m not in self.mats:
            self.mats.append(m)
        n = len(self.bm.faces)
        self.bm.from_mesh(me)
        self.bm.faces.ensure_lookup_table()
        for f in self.bm.faces[n:]:
            f.material_index = self.mats.index(m)
            f.smooth = True
        bpy.data.meshes.remove(me)
        return self

    @staticmethod
    def _m(color, kw):
        return mat(color, **{k: kw.pop(k) for k in ('glow', 'rough', 'metal', 'coat') if k in kw})

    def box(self, x, y, z, dx, dy, dz, color, r=0.03, rot=(0, 0, 0), seg=2, **kw):
        """Box from its low corner; rot (degrees) turns it about its centre."""
        m = self._m(color, kw)
        t = bmesh.new()
        bmesh.ops.create_cube(t, size=1)
        bmesh.ops.scale(t, vec=(dx, dy, dz), verts=t.verts)
        r = min(r, dx * .49, dy * .49, dz * .49)
        if r > 0.002:
            bmesh.ops.bevel(t, geom=t.edges[:], offset=r, segments=seg, profile=.5, affect='EDGES', clamp_overlap=True)
        mt = Matrix.Translation((x + dx / 2, y + dy / 2, z + dz / 2)) @ Euler([math.radians(a) for a in rot]).to_matrix().to_4x4()
        return self._add(t, m, mt)

    def cyl(self, x, y, z, r, h, color, r2=None, n=20, axis='Z', bev=0.012, **kw):
        """Cylinder or cone standing on (x, y, z)."""
        m = self._m(color, kw)
        t = bmesh.new()
        bmesh.ops.create_cone(t, cap_ends=True, segments=n, radius1=r, radius2=r if r2 is None else r2, depth=h)
        if bev:
            e = [e for e in t.edges if any(len(f.verts) > 4 for f in e.link_faces)]
            bmesh.ops.bevel(t, geom=e, offset=min(bev, h * .4, r * .4), segments=2, profile=.5, affect='EDGES', clamp_overlap=True)
        q = {'Z': Matrix(), 'X': Matrix.Rotation(math.pi / 2, 4, 'Y'), 'Y': Matrix.Rotation(-math.pi / 2, 4, 'X')}[axis]
        return self._add(t, m, Matrix.Translation((x, y, z)) @ q @ Matrix.Translation((0, 0, h / 2)))

    def ball(self, x, y, z, r, color, s=(1, 1, 1), rot=(0, 0, 0), u=18, v=12, **kw):
        m = self._m(color, kw)
        t = bmesh.new()
        bmesh.ops.create_uvsphere(t, u_segments=u, v_segments=v, radius=r)
        bmesh.ops.scale(t, vec=s, verts=t.verts)
        return self._add(t, m, Matrix.Translation((x, y, z)) @ Euler([math.radians(a) for a in rot]).to_matrix().to_4x4())

    def tube(self, pts, r, color, n=10, closed=False, **kw):
        """Round bar along points, with ball ends."""
        m = self._m(color, kw)
        pts = [Vector(p) for p in pts]
        if closed:
            pts.append(pts[0])
        for a, b in zip(pts, pts[1:]):
            d = b - a
            t = bmesh.new()
            bmesh.ops.create_cone(t, cap_ends=False, segments=n, radius1=r, radius2=r, depth=d.length)
            self._add(t, m, Matrix.Translation((a + b) / 2) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4())
        for p in pts:
            t = bmesh.new()
            bmesh.ops.create_uvsphere(t, u_segments=n, v_segments=6, radius=r)
            self._add(t, m, Matrix.Translation(p))
        return self

    def ring(self, x, y, z, R, r, color, rot=(0, 0, 0), n=26, k=8, **kw):
        m = self._m(color, kw)
        t = bmesh.new()
        vs = [[t.verts.new(((R + r * math.cos(b)) * math.cos(a), (R + r * math.cos(b)) * math.sin(a), r * math.sin(b)))
               for b in [2 * math.pi * j / k for j in range(k)]] for a in [2 * math.pi * i / n for i in range(n)]]
        for i in range(n):
            for j in range(k):
                t.faces.new((vs[i][j], vs[(i + 1) % n][j], vs[(i + 1) % n][(j + 1) % k], vs[i][(j + 1) % k]))
        return self._add(t, m, Matrix.Translation((x, y, z)) @ Euler([math.radians(a) for a in rot]).to_matrix().to_4x4())

    def lathe(self, x, y, z, profile, color, n=22, **kw):
        """Turned shape from (radius, height) pairs."""
        m = self._m(color, kw)
        t = bmesh.new()
        rows = [[t.verts.new((r * math.cos(a), r * math.sin(a), h)) for a in [2 * math.pi * i / n for i in range(n)]] for r, h in profile]
        for A, B in zip(rows, rows[1:]):
            for i in range(n):
                t.faces.new((A[i], A[(i + 1) % n], B[(i + 1) % n], B[i]))
        t.faces.new(rows[0][::-1])
        t.faces.new(rows[-1])
        return self._add(t, m, Matrix.Translation((x, y, z)))

    def done(self, col=None):
        me = bpy.data.meshes.new(self.name)
        self.bm.to_mesh(me)
        self.bm.free()
        for m in self.mats:
            me.materials.append(m)
        o = bpy.data.objects.new(self.name, me)
        (col or bpy.context.scene.collection).objects.link(o)
        w = o.modifiers.new('wn', 'WEIGHTED_NORMAL')
        w.weight = 90
        return o


# ── props shared by the rooms and the item art ──

def plant(p, x, y, z=0, s=1.0, pot='#f4efe6', leaf='#3f9d5d', leaf2='#63bd6c'):
    p.lathe(x, y, z, [(.13 * s, 0), (.16 * s, .02 * s), (.2 * s, .3 * s), (.17 * s, .3 * s), (.16 * s, .26 * s)], pot)
    p.cyl(x, y, z + .2 * s, .165 * s, .07 * s, '#5b4334')
    for i in range(11):
        a = i * 2.4
        t = 24 + (i % 4) * 14
        L = (.52 - .02 * i) * s
        d = Vector((math.cos(a) * math.sin(math.radians(t)), math.sin(a) * math.sin(math.radians(t)), math.cos(math.radians(t))))
        c = Vector((x, y, z + .26 * s)) + d * L * .62
        p.ball(*c, L * .52, leaf if i % 2 else leaf2, s=(.36, .1, 1), rot=(0, t, math.degrees(a)), u=10, v=8)


def books(p, x, y, z, n=6, h=.24, d=.17, cols=('#ef5d4c', '#ffc53d', '#2f7de1', '#fff6e5', '#35b27a', '#8b63d9')):
    for i in range(n):
        w = .035 + .012 * ((i * 7) % 3)
        k = h * (.82 + .09 * ((i * 5) % 3))
        p.box(x, y, z, w, d, k, cols[i % len(cols)], r=.006, seg=1)
        x += w + .003
    return x


def person(p, x, y, z=0, s=1.0, top='#2f7de1', legs='#33425e', hair='#3a2a24', skin='#f6c9a4', style='short', turn=0, sit=False, glasses=False):
    """Peg-doll resident, about 1.15 m tall at s = 1. Faces -y before turning."""
    keep = p.base
    p.base = keep @ Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(turn), 4, 'Z') @ Matrix.Scale(s, 4)
    b = 0
    if sit:
        for sx in (-.085, .085):
            p.tube([(sx, 0, .07), (sx, -.27, .07), (sx, -.29, -.2)], .07, legs)
            p.ball(sx, -.33, -.27, .078, '#fdfdfb', s=(1, 1.35, .7))
    else:
        b = .3
        for sx in (-.085, .085):
            p.tube([(sx, 0, .1), (sx, 0, .36)], .07, legs)
            p.ball(sx, -.035, .055, .08, '#fdfdfb', s=(1, 1.4, .7))
    p.lathe(0, 0, b, [(.1, -.02), (.175, .02), (.19, .12), (.165, .3), (.11, .42), (.05, .46)], top)
    for sx in (-1, 1):
        p.tube([(sx * .15, 0, b + .35), (sx * .215, -.05, b + .2), (sx * .16, -.19, b + .16)], .046, top)
        p.ball(sx * .15, -.215, b + .16, .05, skin)
    H = b + .66
    p.ball(0, 0, H - .03, .235, skin, s=(1, .94, .9), u=20 * FINE[0], v=12 * FINE[0])
    p.ball(0, .035, H + .035, .262, hair, s=(1.01, .96, .93), u=36 * FINE[0], v=24 * FINE[0], rot=(-14, 0, 0))
    # face plate in front of the hair cap
    p.ball(0, -.06, H - .037, .224, skin, s=(1, .96, .88), u=36 * FINE[0], v=24 * FINE[0])
    if style == 'bun':
        p.ball(0, .12, H + .27, .1, hair)
    if style == 'long':
        p.ball(0, .13, H - .14, .2, hair, s=(1.08, .62, 1.15))
    if style == 'tails':
        for sx in (-1, 1):
            p.ball(sx * .27, .04, H + .05, .085, hair, s=(.85, 1, 1.35))
    for sx in (-1, 1):
        p.ball(sx * .082, -.262, H - .02, .023, '#2b2430', s=(1, .5, 1.35), u=10, v=8)
        p.ball(sx * .15, -.222, H - .085, .032, '#f2917c', s=(1, .4, .7), u=10, v=8)
        if glasses:
            p.ring(sx * .085, -.275, H - .015, .058, .009, '#54433a', rot=(90, 0, 0), n=16, k=6)
    p.base = keep


def cat(p, x, y, z=0, c='#f0a04b', c2='#fff4e2', turn=0, sleep=False):
    keep = p.base
    p.base = keep @ Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(turn), 4, 'Z')
    if sleep:
        p.ball(0, 0, .1, .2, c, s=(1.15, .85, .55))
        p.tube([(.2, .02, .06), (.2, -.14, .06), (.06, -.2, .06)], .035, c)
        hx, hy, hz = -.15, -.11, .13
    else:
        p.lathe(0, 0, 0, [(.1, 0), (.14, .06), (.11, .2), (.07, .28)], c)
        p.tube([(.05, .1, .04), (.2, .13, .05), (.25, .04, .12)], .028, c)
        for sx in (-.05, .05):
            p.ball(sx, -.11, .035, .036, c2)
        hx, hy, hz = 0, -.03, .34
    p.ball(hx, hy, hz, .115, c, s=(1.08, .95, .92))
    p.ball(hx, hy - .09, hz - .035, .046, c2, s=(1.2, .7, .8))
    for sx in (-1, 1):
        p.cyl(hx + sx * .066, hy, hz + .07, .042, .075, c, r2=.004, n=8, bev=0)
        if not sleep:
            p.ball(hx + sx * .045, hy - .1, hz + .018, .013, '#2b2430', u=8, v=6)
    p.base = keep


def stool(p, x, y, c='#ffc53d', h=.62, leg='#e9eef2'):
    p.cyl(x, y, h - .07, .17, .08, c, bev=.03)
    for a in range(4):
        t = math.pi / 4 + a * math.pi / 2
        p.tube([(x + .1 * math.cos(t), y + .1 * math.sin(t), h - .08), (x + .17 * math.cos(t), y + .17 * math.sin(t), .02)], .016, leg, n=8)
    p.ring(x, y, .2, .15, .011, leg, n=20, k=6)


def rail(p, x0, x1, y, z, axis='X'):
    """Aluminium rail: two lips around a dark groove, fixed on a wall face at y (axis X) or x (axis Y)."""
    for dz, dy, h, c in ((0, .05, .12, '#d7dee3'), (.045, .056, .03, '#77858f')):
        if axis == 'X':
            p.box(x0, y - dy, z + dz, x1 - x0, dy, h, c, r=.008, seg=1, rough=.35)
        else:
            p.box(y, x0, z + dz, dy, x1 - x0, h, c, r=.008, seg=1, rough=.35)
