"""Item art: each entry builds one object and says how to frame it. python props.py OUT_DIR [name ...]"""
from scene import *
import rooms
from rooms import BY, R1, R2


def rail_piece(p, x0, x1, z=R1):
    rail(p, x0, x1, BY, z)



# ── the nine modules ──
def cookwall():
    p = rooms.m_cookwall(); rail_piece(p, .1, 2.3); rail_piece(p, .1, 2.3, R2); return p, (1.18, BY - .35, 1.28), 7.6


def desk():
    p = rooms.m_desk(); rail_piece(p, 2.4, 4.35); return p, (3.38, BY - .4, 1.0), 5.6


def bar():
    return rooms.m_bar(), (3.1, 2.65, .5), 5.4


def island():
    return rooms.m_island(), (3.15, 2.35, .55), 7.4


def tallcab():
    return rooms.m_tallcab(), (3.62, BY - .3, 1.43), 8.0


def partition():
    return rooms.m_partition(), (.75, 1.78, .67), 4.6


def handrail():
    p = rooms.m_handrail(); rail_piece(p, 2.5, 4.74); return p, (3.62, BY - .15, 1.08), 4.7


def guard():
    return rooms.m_guard(), (3.22, 2.98, .42), 4.2


def panel():
    p = rooms.m_panel(); rail_piece(p, 2.9, 4.25, R2 - .02); return p, (3.57, BY - .1, 2.14), 3.6


# ── three problems ──
def lock():
    p = Part('lock')
    p.box(-.42, -.2, 0, .84, .4, .72, '#ffc53d', r=.12, seg=5, coat=.5, rough=.35)
    p.tube([(.27 * math.cos(a), 0, .92 + .3 * math.sin(a)) for a in [math.pi * i / 40 for i in range(41)]], .085, '#cfd8e0', n=18, rough=.25, metal=.2)
    for s in (-.27, .27):
        p.cyl(s, 0, .62, .085, .32, '#cfd8e0', rough=.25, metal=.2)
    p.cyl(0, -.17, .42, .1, .06, '#5a3a12', axis='Y')
    p.box(-.04, -.225, .17, .08, .05, .24, '#5a3a12', r=.02)
    # key bends away: the wall it guards
    for i in range(3):
        p.box(-.95 + i * .64, .3, 0, .6, .26, .3, '#ef6a4c', r=.035)
        p.box(-1.1 + i * .64, .3, .32, .6, .26, .3, '#f58263', r=.035)
    return p, (-.02, .05, .55), 5.0


def pot():
    p = Part('pot')
    p.box(-.8, -.55, 0, 1.6, 1.1, .16, '#39404f', r=.06, seg=3)
    p.ring(0, 0, .19, .36, .03, '#ff7a4d', glow=2)
    p.lathe(0, 0, .2, [(.46, 0), (.52, .04), (.54, .5), (.5, .5), (.48, .46)], '#ff5d5d', n=40, coat=.7, rough=.25)
    p.ball(0, 0, .7, .53, '#ff7b74', s=(1, 1, .3), coat=.7, rough=.25, u=32)
    p.ball(0, 0, .91, .085, '#fff')
    for s in (-1, 1):
        p.tube([(s * .52, -.1, .56), (s * .68, -.1, .56), (s * .68, .1, .56), (s * .52, .1, .56)], .038, '#fff')
    for x, y, z, r in ((-.38, .1, 1.12, .12), (-.27, .12, 1.3, .15), (.36, .06, 1.2, .13), (.46, .1, 1.4, .17)):
        p.ball(x, y, z, r, '#fff')
    return p, (0, 0, .75), 5.4


def hammer():
    p = Part('hammer')
    for r in range(3):
        for i in range(3):
            if (r, i) in ((2, 2), (2, 1)):
                continue
            p.box(-.95 + i * .5 + (r % 2) * .2, .12, r * .27, .47, .3, .25, ('#ef6a4c', '#f58263')[(i + r) % 2], r=.035)
    for x, y, z, a in ((.5, -.35, 0, 20), (.95, -.1, 0, 50), (.2, -.5, 0, -15)):
        p.box(x, y, z, .24, .2, .16, '#f58263', r=.03, rot=(0, 0, a))
    p.tube([(1.0, -.12, .32), (.2, -.12, 1.3)], .06, '#e9a55d', n=14)
    p.box(-.18, -.36, 1.12, .62, .46, .42, '#6f7f92', r=.07, seg=4, rot=(0, 39, 0), rough=.3, metal=.2)
    p.box(-.25, -.38, 1.1, .1, .5, .46, '#9db0c2', r=.04, seg=3, rot=(0, 39, 0), rough=.3)
    return p, (.05, 0, .68), 5.6


# ── four steps of a returned module ──
def crate():
    p = Part('crate')
    p.box(-.5, -.5, 0, 1, 1, .8, '#e9b06a', r=.04)
    p.box(-.1, -.51, .0, .2, 1.02, .81, '#ffd99a', r=.01)
    p.box(-.3, -.3, .74, .6, .55, .42, '#2f7de1', r=.05, seg=3)
    p.box(-.24, -.32, .8, .48, .06, .28, '#4b93ee', r=.03)
    p.box(-.09, -.35, 1.0, .18, .04, .035, '#fff', r=.012)
    p.box(.52, -.42, .02, .05, .84, .78, '#e9b06a', r=.01)
    return p, (0, 0, .5), 4.6


def truck():
    p = Part('truck')
    p.box(-1.05, -.42, .3, 1.45, .84, .95, '#fffaf0', r=.07, seg=4)
    p.box(-.92, -.45, .52, 1.18, .05, .34, '#2f9e6e', r=.03)
    p.box(.42, -.4, .3, .62, .8, .68, '#2f9e6e', r=.12, seg=5)
    p.box(.62, -.415, .6, .3, .05, .28, '#bfe9ff', r=.04, rough=.2)
    p.box(1.0, -.31, .6, .06, .62, .28, '#bfe9ff', r=.03, rough=.2)
    p.box(-1.05, -.38, .2, 2.12, .76, .14, '#39404f', r=.03)
    for x in (-.62, .68):
        for y in (-.46, .3):
            p.cyl(x, y, .21, .21, .16, '#2b3245', axis='Y', n=26, bev=.03)
            p.cyl(x, y - .012, .21, .1, .184, '#dfe7ee', axis='Y', n=20)
    p.ball(1.07, -.26, .44, .06, '#ffe08a', glow=1.5)
    p.ball(1.07, .26, .44, .06, '#ffe08a', glow=1.5)
    return p, (0, 0, .62), 5.4


def factory():
    p = Part('factory')
    p.box(-.95, -.5, 0, 1.9, 1, .1, '#dfe7ee', r=.04)
    p.box(-.85, -.4, .1, 1.7, .8, .62, '#ff8a4c', r=.04)
    for i in range(3):
        x = -.85 + i * .567
        t = bmesh.new()
        v = [t.verts.new(c) for c in ((x, -.4, .7), (x + .56, -.4, .7), (x, -.4, 1.05), (x, .4, .7), (x + .56, .4, .7), (x, .4, 1.05))]
        for f in ((0, 1, 2), (3, 5, 4), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)):
            t.faces.new([v[j] for j in f])
        p._add(t, mat('#fffaf0'), Matrix())
        p.box(x + .09, -.43, .3, .38, .06, .26, '#bfe9ff', r=.03, glow=.15)
    p.cyl(.62, .12, .7, .12, .95, '#ffc53d', r2=.1)
    p.cyl(.62, .12, 1.48, .115, .08, '#fff')
    for x, z, r in ((.66, 1.78, .13), (.8, 1.95, .17)):
        p.ball(x, .12, z, r, '#fff')
    return p, (0, 0, .85), 5.6


def house():
    p = Part('house')
    p.cyl(0, 0, 0, 1.0, .1, '#8fd14f', n=48, bev=.04)
    p.box(-.55, -.42, .1, 1.1, .9, .72, '#fffaf0', r=.04)
    t = bmesh.new()
    a = [(-.68, -.55, .8), (.68, -.55, .8), (0, -.55, 1.38), (-.68, .58, .8), (.68, .58, .8), (0, .58, 1.38)]
    v = [t.verts.new(c) for c in a]
    for f in ((0, 1, 2), (3, 5, 4), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)):
        t.faces.new([v[j] for j in f])
    bmesh.ops.bevel(t, geom=t.edges[:], offset=.05, segments=3, profile=.5, affect='EDGES')
    p._add(t, mat('#ff5d5d'), Matrix())
    p.box(-.13, -.45, .1, .28, .06, .46, '#2f7de1', r=.03)
    p.ball(.09, -.46, .33, .026, '#ffc53d')
    for x in (-.4, .28):
        p.box(x - .02, -.45, .4, .2, .05, .2, '#ffe08a', r=.02, glow=.9)
    p.ball(0, -.55, 1.06, .1, '#fff', s=(1, .3, 1))
    p.ball(-.72, -.25, .26, .2, '#3f9d5d')
    p.ball(.76, .0, .22, .17, '#63bd6c')
    return p, (0, 0, .66), 5.0


# ── two more menu icons ──
def pad_():
    p = Part('gamepad')
    p.box(-.62, -.13, .1, 1.24, .26, .62, '#fffaf0', r=.13, seg=6)
    for s in (-1, 1):
        p.ball(s * .55, 0, .26, .27, '#fffaf0', s=(.95, .62, 1.25), rot=(0, s * -24, 0), u=28, v=18)
    p.box(-.47, -.17, .4, .26, .08, .085, '#39404f', r=.025)
    p.box(-.383, -.17, .313, .085, .08, .26, '#39404f', r=.025)
    for x, z, c in ((.34, .57, '#ff5d5d'), (.46, .45, '#ffc53d'), (.34, .33, '#35b27a'), (.22, .45, '#2f7de1')):
        p.cyl(x, -.2, z, .058, .1, c, axis='Y', bev=.02)
    for s in (-.15, .13):
        p.cyl(s, -.2, .26, .085, .1, '#39404f', axis='Y', bev=.02)
    return p, (0, 0, .36), 4.0


def coins():
    p = Part('coins')
    for x, y, n in ((-.42, .1, 3), (.02, .16, 6), (.44, .06, 4)):
        for i in range(n):
            q = .02 * ((i * 7) % 3 - 1)
            p.cyl(x + q, y, i * .115, .235, .105, '#ffc53d' if i % 2 else '#ffb21f', n=32, bev=.025, coat=.6, rough=.3)
    p.cyl(-.12, -.42, .28, .28, .1, '#ffc53d', axis='Y', n=36, bev=.03, coat=.6, rough=.3)
    p.cyl(-.12, -.435, .28, .2, .04, '#ffdb74', axis='Y', n=32, bev=.01)
    p.box(-.2, -.45, .26, .16, .03, .045, '#e8950c', r=.01)
    p.box(-.142, -.45, .2, .045, .03, .16, '#e8950c', r=.01)
    plant(p, .52, -.38, 0, .62, pot='#2f9e6e')
    return p, (.03, 0, .4), 4.2


def toolbox():
    p = Part('toolbox')
    p.box(-.7, -.32, 0, 1.4, .64, .5, '#ff5d5d', r=.08, seg=4, coat=.4)
    p.box(-.74, -.35, .46, 1.48, .7, .14, '#ff7b74', r=.05, seg=3)
    p.tube([(-.3, 0, .58), (-.3, 0, .8), (.3, 0, .8), (.3, 0, .58)], .05, '#39404f', n=14)
    for x in (-.42, .42):
        p.box(x - .08, -.38, .36, .16, .07, .22, '#ffc53d', r=.02)
    # a length of rail leaning on it
    p.base = Matrix.Translation((.1, -.52, .1)) @ Matrix.Rotation(math.radians(-9), 4, 'Y')
    p.box(-.95, 0, 0, 1.9, .12, .1, '#d7dee3', r=.02, rough=.3)
    p.box(-.95, 0, .2, 1.9, .12, .1, '#d7dee3', r=.02, rough=.3)
    p.box(-.95, .05, .05, 1.9, .07, .2, '#77858f', r=.01)
    return p, (0, -.1, .36), 4.6


def cloud():
    p = Part('cloud')
    for x, z, r in ((-.95, .3, .34), (-.45, .5, .52), (.15, .62, .62), (.7, .42, .46), (1.1, .26, .28), (.1, .25, .4), (-.5, .2, .34)):
        p.ball(x, 0, z, r, '#ffffff', s=(1, .8, .92), u=40, v=28)
    return p, (.05, 0, .52), 6.4


def sun():
    p = Part('sun')
    p.ball(0, 0, 0, .55, '#ffc53d', u=48, v=32, glow=.35)
    for i in range(10):
        a = i * math.pi / 5
        p.tube([(.76 * math.cos(a), 0, .76 * math.sin(a)), (.95 * math.cos(a), 0, .95 * math.sin(a))], .085, '#ffb21f', n=16, glow=.35)
    return p, (0, 0, 0), 5.0


def moon():
    p = Part('moon')
    p.ball(0, 0, 0, .8, '#fff0bd', u=56, v=40, glow=.35)
    for x, z, r in ((-.25, .3, .17), (.3, .05, .12), (-.05, -.32, .14), (.38, .42, .08)):
        p.ball(x, -.68 + (x * x + z * z) * .75, z, r, '#f3d98f', s=(1, .3, 1), glow=.2, u=24, v=16)
    return p, (0, 0, 0), 5.0


def resident(**kw):
    def f():
        p = Part('who')
        FINE[0] = 3
        person(p, 0, 0, 0, 1.0, turn=20, **kw)
        FINE[0] = 1
        return p, (0, 0, .9), 3.1
    return f


def railcut():
    """Cut-away of the wall: stud wall, rail, wiring channel, hook, module."""
    p = Part('railcut')
    p.box(-1.5, .5, -.9, 3.0, .3, 2.1, '#bfdcf0', r=.02)
    p.box(-1.5, .78, -.9, 3.0, .06, 2.1, '#ffffff', r=.02)
    # rail pulled off the wall
    y = -.25
    for z, h, c in ((-.02, .1, '#d7dee3'), (.28, .1, '#d7dee3')):
        p.box(-1.5, y, z, 3.0, .24, h, c, r=.025, rough=.3, metal=.25)
    p.box(-1.5, y + .17, .0, 3.0, .07, .36, '#aebac3', r=.015, rough=.35, metal=.2)
    for x in (-1.05, 0, 1.05):
        p.cyl(x, y + .1, .18, .045, .55, '#8693a0', axis='Y', rough=.3, metal=.3)
    # wiring channel inside the groove
    p.box(-1.5, y + .06, .1, 3.0, .1, .16, '#39404f', r=.02)
    for z, c in ((.135, '#ff5d5d'), (.18, '#ffc53d'), (.225, '#35b27a')):
        p.tube([(-1.62, y + .05, z), (1.62, y + .05, z)], .017, c)
    for x in (-.5, .5):
        p.box(x - .1, y + .0, .1, .2, .08, .16, '#8dffb0', r=.03, glow=1)
    # hook with its lock pin
    y = -.95
    for x in (-.72, .72):
        p.box(x - .13, y, -.32, .26, .09, .8, '#ff7a4d', r=.04, seg=3)
        p.box(x - .13, y, .4, .26, .34, .09, '#ff7a4d', r=.035, seg=3)
        p.box(x - .13, y + .27, .28, .26, .08, .2, '#ff7a4d', r=.03)
        p.cyl(x, y - .05, .02, .062, .16, '#fff', axis='Y')
    # module: small cabinet
    y = -2.35
    p.base = Matrix.Translation((0, 0, -.62))
    p.box(-1.05, y, -.62, 2.1, .62, .92, '#2f7de1', r=.06, seg=4)
    for i in range(2):
        p.box(-.98 + i * .99, y - .05, -.55, .96, .08, .78, '#4b93ee', r=.045, seg=3)
        p.box(-.65 + i * .99, y - .09, .06, .3, .05, .045, '#fff', r=.02)
    p.box(-1.12, y - .05, .3, 2.24, .72, .08, '#ffd089', r=.03)
    plant(p, .7, y + .3, .38, .55, pot='#fff')
    books(p, -.75, y + .22, .38, 6, .34, .22)
    return p, (0, -.75, -.1), 12.4


PROPS = dict(cookwall=cookwall, desk=desk, bar=bar, island=island, tallcab=tallcab, partition=partition,
             handrail=handrail, guard=guard, panel=panel, lock=lock, pot=pot, hammer=hammer,
             crate=crate, truck=truck, factory=factory, house=house, gamepad=pad_, toolbox=toolbox, cloud=cloud, sun=sun, moon=moon, coins=coins, railcut=railcut,
             who_starter=resident(top='#ffc53d', legs='#3a5fa8', hair='#33262b'),
             who_family=resident(top='#ff5d5d', legs='#3a5fa8', hair='#5a3524', style='bun'),
             who_senior=resident(top='#5a6ff0', legs='#4b4f6b', hair='#f2f0f8', glasses=True))


def logo(out, spp):
    """Game title: chunky letters, white faces and deep blue sides. FONT = path to Lilita One (OFL)."""
    reset()
    font = bpy.data.fonts.load(os.environ['FONT'])
    faces, side = (mat('#ffffff', glow=.12), mat('#ffc021', glow=.3)), mat('#2a2f7a')
    for row, (word, z, size) in enumerate((('TAYA', 1.13, 1.5), ('CRAFT', 0, 1.26))):
        x, made = 0, []
        for i, ch in enumerate(word):
            c = bpy.data.curves.new(ch, 'FONT')
            c.body, c.font, c.size, c.extrude, c.bevel_depth, c.bevel_resolution = ch, font, size, .2, .016, 4
            o = bpy.data.objects.new(ch, c)
            bpy.context.scene.collection.objects.link(o)
            bpy.context.view_layer.update()
            me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
            bpy.data.objects.remove(o)
            me.materials.clear()
            me.materials.append(faces[row])
            me.materials.append(side)
            for f in me.polygons:
                f.material_index = 0 if f.normal.z > .3 else 1
            xs = [v.co.x for v in me.vertices]
            o = bpy.data.objects.new(ch, me)
            bpy.context.scene.collection.objects.link(o)
            o.location = (x - min(xs), 0, z + (.045 if (i + row) % 2 else -.02))
            o.rotation_euler = (math.radians(90), math.radians((-4, 3, -2, 4, -3)[i]), 0)
            x += max(xs) - min(xs) + (.09, .18)[row]   # keep the letters, and the legs of the A, apart
            made.append(o)
        for o in made:
            o.location.x -= x / 2
    world('#ffffff', .75)
    light('SUN', (-2, -5, 6), (0, 0, 0), 2.2, '#fff6e6', .2)
    camera((0, 0, .92), -90, -20, 11, 88)
    shoot(f'{out}/logo.png', 1300, 760, spp)


def draw(name, out, spp=64):
    reset()
    p, at, dist = PROPS[name]()
    p.done()
    world('#eaf3ff', .85)
    t = Vector(at)
    light('SUN', t + Vector((3.5, -5, 6)), t, 2.6, '#fff2da', .25)
    light('AREA', t + Vector((-4, -2, 1.5)), t, 60, '#cfe0ff', 3)
    w, h = (1500, 1000) if name == 'railcut' else (640, 640)
    camera(at, *((-90, 4) if name in ('cloud', 'sun', 'moon') else (-58, 24)), dist, 72)
    shoot(f'{out}/{name}.png', w, h, spp)


if __name__ == '__main__':
    for n in sys.argv[2:] or [*PROPS, 'logo']:
        (logo if n == 'logo' else lambda out, spp: draw(n, out, spp))(sys.argv[1], int(os.environ.get('SPP', 64)))
