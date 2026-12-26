"""The three rooms: one shell, three sets of modules. Each function returns its parts in pop-in order."""
from kit import *

W, D, H = 6.0, 5.0, 3.0      # room size
R1, R2 = 1.18, 2.12          # heights of the two wall rails
BY = D                       # inner face of the back wall

LOOK = {
    'starter': dict(wall='#cfe6f5', wall2='#bfdcf0', cap='#ffffff', floor=('#e9b97c', '#e3af70', '#efc48a'), base='#ffffff', slab='#f7fbff'),
    'family': dict(wall='#fff1d3', wall2='#ffe8bd', cap='#ffffff', floor=('#dba36c', '#d39963', '#e2ad78'), base='#fffaf0', slab='#fff6e4'),
    'senior': dict(wall='#a3a6ea', wall2='#9599e2', cap='#d9dbff', floor=('#b98362', '#b07a5a', '#c28d6b'), base='#d9dbff', slab='#c9ccf7'),
}


def shell(k):
    L = LOOK[k]
    p = Part('shell')
    p.box(-.3, -.12, -.42, W + .42, D + .42, .4, L['slab'], r=.12, seg=4)
    n, w = 10, D / 10
    for i in range(n):                      # floor boards along x
        cuts = [0, 1.7 + (i * 1.37) % 1.5, 4 + (i * .83) % 1.3, W]
        for j, (a, b) in enumerate(zip(cuts, cuts[1:])):
            p.box(a + .004, i * w + .004, -.03, b - a - .008, w - .008, .03, L['floor'][(i * 2 + j) % 3], r=.008, seg=1)
    # back wall with a door opening, left wall with a window opening
    dx0, dx1, dh = 4.86, 5.7, 2.06
    p.box(-.18, BY, 0, dx0 + .18, .18, H, L['wall'], r=.0)
    p.box(dx1, BY, 0, W - dx1, .18, H, L['wall'], r=.0)
    p.box(dx0, BY, dh, dx1 - dx0, .18, H - dh, L['wall'], r=.0)
    wy0, wy1, wz0, wz1 = 1.0, 3.1, 1.0, 2.4
    p.box(-.18, 0, 0, .18, wy0, H, L['wall2'], r=0)
    p.box(-.18, wy1, 0, .18, D - wy1, H, L['wall2'], r=0)
    p.box(-.18, wy0, 0, .18, wy1 - wy0, wz0, L['wall2'], r=0)
    p.box(-.18, wy0, wz1, .18, wy1 - wy0, H - wz1, L['wall2'], r=0)
    p.box(-.22, BY - .02, H, W + .24, .24, .07, L['cap'], r=.03)
    p.box(-.22, -.02, H, .24, D + .04, .07, L['cap'], r=.03)
    p.box(0, BY - .035, 0, dx0, .035, .13, L['base'], r=.012)
    p.box(dx1, BY - .035, 0, W - dx1, .035, .13, L['base'], r=.012)
    p.box(0, 0, 0, .035, D, .13, L['base'], r=.012)
    # window: frame, sky behind
    sky = {'starter': ('#9fdcff', 1.5), 'family': ('#ffd27a', 1.4), 'senior': ('#2b2f78', .7)}[k]
    p.box(-.17, wy0, wz0, .02, wy1 - wy0, wz1 - wz0, sky[0], r=0, glow=sky[1])
    f = '#ffffff'
    for y in (wy0 - .05, (wy0 + wy1) / 2 - .035, wy1 - .02):
        p.box(-.12, y, wz0 - .05, .16, .07, wz1 - wz0 + .1, f, r=.015)
    for z in (wz0 - .05, wz1 - .02):
        p.box(-.125, wy0 - .06, z, .175, wy1 - wy0 + .12, .08, f, r=.015)
    p.box(-.02, wy0 - .12, wz0 - .1, .2, wy1 - wy0 + .24, .06, f, r=.02)
    # door
    dc = {'starter': '#ffc53d', 'family': '#ff8a4c', 'senior': '#f3b56b'}[k]
    p.box(dx0, BY + .05, 0, dx1 - dx0, .08, dh, dc, r=.02)
    for z in (.2, 1.08):
        p.box(dx0 + .12, BY + .03, z, dx1 - dx0 - .24, .04, .78, dc, r=.03)
    p.ball(dx0 + .13, BY + .01, 1.02, .045, '#fff6e0', rough=.3)
    for x in (dx0 - .06, dx1 - .02):
        p.box(x, BY - .04, 0, .08, .1, dh + .05, f, r=.015)
    p.box(dx0 - .075, BY - .055, dh, dx1 - dx0 + .15, .12, .09, f, r=.015)
    # the product: two aluminium rails set into the back wall
    rail(p, .12, 4.72, BY, R1)
    rail(p, .12, 4.72, BY, R2)
    return p


def skydeco(k):
    p = Part('skydeco')
    if k == 'senior':
        p.ball(-.14, 2.45, 2.02, .16, '#fff1c2', s=(.08, 1, 1), glow=3)
        for sy, sz in ((1.25, 2.2), (1.5, 1.7), (1.9, 2.1), (2.75, 1.5), (2.1, 1.45), (1.35, 1.35)):
            p.ball(-.14, sy, sz, .022, '#ffffff', s=(.3, 1, 1), glow=4, u=8, v=6)
    else:
        for sy, sz, r in ((1.5, 1.95, .13), (1.66, 2.0, .17), (1.84, 1.95, .12), (2.5, 1.5, .1), (2.63, 1.54, .13), (2.77, 1.5, .09)):
            p.ball(-.145, sy, sz, r, '#ffffff', s=(.08, 1, .8), glow=1.6)
    return p


def counter(p, x, w, body, top, handle='#ffffff'):
    y = BY - .66
    p.box(x + .03, y + .07, 0, w - .06, .57, .1, '#4b5568', r=.01)
    n = max(1, round(w / .55))
    p.box(x, y + .05, .1, w, .6, .74, body, r=.02)
    for i in range(n):
        p.box(x + i * w / n + .015, y, .13, w / n - .03, .06, .68, body, r=.025)
        p.box(x + (i + .5) * w / n - .09, y - .025, .7, .18, .03, .03, handle, r=.012)
    p.box(x - .02, y - .02, .84, w + .04, .67, .07, top, r=.025)


def pan(p, x, z, r, c):
    y = BY - .12
    p.cyl(x, y, z, r, .05, c, axis='Y', bev=.015)
    p.cyl(x, y - .008, z, r * .8, .02, '#39404f', axis='Y', bev=.004)
    p.tube([(x, y + .02, z + r * .9), (x, y + .02, z + r + .19)], .016, '#39404f', n=8)


def cube(p, x, z, w, h, c, back='#ffffff', d=.3):
    """Open shelf box hung on a rail."""
    y = BY - .06 - d
    t = .028
    p.box(x, y + d - .02, z, w, .02, h, back, r=.004, seg=1)
    p.box(x, y, z, w, d, t, c, r=.01)
    p.box(x, y, z + h - t, w, d, t, c, r=.01)
    p.box(x, y, z, t, d, h, c, r=.01)
    p.box(x + w - t, y, z, t, d, h, c, r=.01)
    return y


# ── 25–40: morning ──

def m_cookwall(at=(0, 0, 0)):
    p = Part('cookwall', at)
    counter(p, .16, 2.05, '#2f7de1', '#fff3dc')
    y = BY - .36
    p.box(1.42, y - .22, .905, .62, .46, .025, '#2b3245', r=.02, rough=.3)
    for x in (1.58, 1.88):
        p.ring(x, y, .935, .09, .012, '#ff7a4d', glow=1.2, n=20, k=6)
    p.lathe(1.58, y, .94, [(.12, 0), (.14, .02), (.14, .15), (.13, .16)], '#ff5d5d', coat=.6, rough=.3)
    p.ball(1.58, y, 1.1, .13, '#ff5d5d', s=(1, 1, .25), coat=.6, rough=.3)
    p.ball(1.58, y, 1.145, .026, '#fff')
    p.box(.36, y - .17, .895, .56, .36, .025, '#dfe7ee', r=.02, rough=.3)
    p.tube([(.64, y + .22, .9), (.64, y + .22, 1.14), (.64, y + .06, 1.14), (.64, y + .06, 1.08)], .018, '#c6d2db', rough=.3)
    p.cyl(1.1, y + .05, .91, .055, .16, '#35b27a')
    p.cyl(1.24, y + .08, .91, .05, .12, '#ffc53d')
    p.box(.3, BY - .13, R1 - .06, 1.9, .07, .05, '#2f7de1', r=.015)
    for x, r, c in ((.5, .13, '#ffc53d'), (.84, .11, '#ff7a4d'), (1.14, .09, '#35b27a')):
        p.tube([(x, BY - .11, R1 - .04), (x, BY - .11, R1 - .1)], .01, '#77858f', n=6)
    for x, z, w, c in ((.22, 2.0, .62, '#2f7de1'), (.86, 2.0, .62, '#fff3dc'), (1.5, 2.0, .62, '#2f7de1')):
        p.box(x, BY - .36, z - .1, w - .02, .31, .56, c, r=.03)
        p.box(x + w / 2 - .08, BY - .385, z - .04, .16, .03, .03, '#ffffff' if c != '#fff3dc' else '#2f7de1', r=.01)
    for x, r, c in ((.5, .13, '#ffc53d'), (.86, .11, '#ff7a4d'), (1.18, .09, '#35b27a')):
        pan(p, x, 1.42 + r * .2, r, c)
    return p


def m_desk(at=(0, 0, 0)):
    p = Part('desk', at)
    x, y = 2.5, BY - .8
    p.box(x, BY - .12, .62, 1.75, .07, .72, '#ffffff', r=.03)
    p.box(x, y, .74, 1.75, .72, .06, '#ffd089', r=.025)
    for sx in (x + .1, x + 1.6):
        p.tube([(sx, BY - .12, .4), (sx, y + .16, .74)], .024, '#2f7de1')
        p.box(sx - .06, BY - .14, R1 - .06, .12, .1, .24, '#2f7de1', r=.02)
    p.tube([(x + 1.05, BY - .1, R1 + .06), (x + 1.05, BY - .24, R1 + .06)], .025, '#4a5568')
    p.box(x + .62, BY - .3, .98, .86, .05, .5, '#2b3245', r=.025, rough=.35)
    p.box(x + .65, BY - .306, 1.01, .8, .01, .44, '#54c7ff', r=.004, seg=1, glow=1.1)
    for i, (w, c) in enumerate(((.3, '#ffffff'), (.46, '#ffe27a'), (.22, '#ffffff'), (.38, '#ff9f7a'))):
        p.box(x + .71, BY - .314, 1.36 - i * .085, w, .01, .035, c, r=.004, seg=1, glow=1.2)
    p.box(x + .1, y + .12, .8, .4, .28, .02, '#dbe3ea', r=.01)
    p.box(x + .1, y + .39, .81, .4, .02, .26, '#dbe3ea', r=.01, rot=(-14, 0, 0))
    p.box(x + .125, y + .378, .83, .35, .01, .21, '#fff0b8', r=.004, seg=1, glow=.9, rot=(-14, 0, 0))
    p.box(x + .78, y + .14, .8, .44, .15, .022, '#ffffff', r=.01)
    p.cyl(x + 1.42, y + .2, .8, .045, .1, '#ff5d5d')
    p.tube([(x + 1.62, y + .52, .8), (x + 1.62, y + .52, 1.12), (x + 1.45, y + .4, 1.3)], .015, '#ffc53d')
    p.lathe(x + 1.43, y + .385, 1.2, [(.1, 0), (.09, .03), (.04, .12)], '#ffc53d')
    return p


def m_cubes(at=(0, 0, 0)):
    p = Part('cubes', at)
    y = cube(p, 2.5, 1.92, .62, .5, '#ffc53d')
    books(p, 2.55, y + .05, 1.95, 6, .32)
    y = cube(p, 3.16, 2.1, .5, .4, '#2f7de1')
    plant(p, 3.4, y + .14, 2.13, .42)
    y = cube(p, 3.7, 1.92, .62, .5, '#ff7a4d')
    p.box(3.78, y + .08, 1.95, .2, .16, .2, '#fff3dc', r=.02)
    p.ball(4.13, y + .15, 2.05, .1, '#35b27a')
    p.ring(4.13, y + .15, 2.05, .15, .014, '#fff', rot=(60, 20, 0))
    return p


def m_bar(at=(0, 0, 0)):
    p = Part('bar', at)
    p.box(2.2, 2.42, 0, 1.0, .62, .9, '#ff7a4d', r=.04)
    for i in range(2):
        p.box(2.25 + i * .46, 2.39, .1, .43, .05, .72, '#ff9468', r=.025)
        p.box(2.38 + i * .46, 2.365, .68, .17, .03, .03, '#fff', r=.01)
    p.box(2.16, 2.36, .9, 1.08, .74, .07, '#fff3dc', r=.03)
    p.box(3.1, 2.46, .8, .98, .52, .06, '#ffd089', r=.025)       # pulled-out leaf
    p.box(3.96, 2.5, 0, .06, .44, .8, '#ffffff', r=.02)
    stool(p, 3.35, 2.18, '#2f7de1', .56)
    stool(p, 3.8, 2.18, '#ffc53d', .56)
    p.cyl(2.5, 2.75, .97, .17, .025, '#ffffff')
    for i, c in enumerate(('#ff5d5d', '#ffc53d', '#8fd14f')):
        p.ball(2.45 + i * .07, 2.72 + (i % 2) * .08, 1.05, .062, c)
    p.lathe(2.95, 2.7, .97, [(.035, 0), (.05, .02), (.055, .13), (.05, .13)], '#54c7ff')
    p.cyl(3.6, 2.7, .86, .11, .02, '#fff')
    p.cyl(3.6, 2.7, .88, .075, .05, '#f0b35a', bev=.02)
    return p


def sofa(p, x, y, L, c, c2, pil):
    """Two-seater against the left wall, facing +x."""
    p.box(x, y, .1, .92, L, .28, c, r=.09, seg=4)
    p.box(x, y, .18, .26, L, .62, c, r=.11, seg=4)
    for yy in (y - .04, y + L - .2):
        p.box(x, yy, .1, .9, .24, .5, c, r=.1, seg=4)
    n = 2
    for i in range(n):
        w = (L - .4) / n
        p.box(x + .22, y + .2 + i * w + .01, .34, .68, w - .02, .19, c2, r=.075, seg=4)
    p.box(x + .24, y + .26, .5, .15, .38, .36, pil[0], r=.07, seg=4, rot=(0, -18, 8))
    p.box(x + .25, y + L - .62, .5, .15, .36, .34, pil[1], r=.07, seg=4, rot=(0, -20, -10))


def starter():
    out = []
    p = Part('rug')
    p.cyl(1.75, 1.35, 0, 1.12, .03, '#ff9fb0', n=48)
    p.cyl(1.75, 1.35, .012, .92, .024, '#ffd3da', n=48)
    p.cyl(1.75, 1.35, .02, .62, .02, '#ff9fb0', n=48)
    out.append(p)
    p = Part('sofa')
    sofa(p, .12, .42, 1.95, '#2fae9d', '#4cc7b4', ('#ffc53d', '#ff7a4d'))
    out.append(p)
    p = Part('table')
    p.cyl(1.85, 1.3, .32, .4, .05, '#fff3dc', n=36, bev=.02)
    for a in range(3):
        p.tube([(1.85 + .2 * math.cos(a * 2.1), 1.3 + .2 * math.sin(a * 2.1), .32), (1.85 + .3 * math.cos(a * 2.1), 1.3 + .3 * math.sin(a * 2.1), .02)], .022, '#ffc53d')
    p.box(1.68, 1.22, .37, .3, .16, .05, '#3a4157', r=.03)
    for sx in (1.72, 1.94):
        p.ball(sx, 1.24, .38, .06, '#3a4157', s=(1, 1.3, .7))
    p.ball(1.77, 1.3, .425, .018, '#ff5d5d')
    p.ball(1.9, 1.3, .425, .018, '#54c7ff')
    p.cyl(2.07, 1.45, .37, .045, .1, '#ff5d5d')
    out.append(p)
    out += [m_cookwall(), m_bar(), m_desk(), m_cubes()]
    p = Part('worker')
    p.cyl(3.55, 3.75, 0, .2, .04, '#3a4157')
    p.tube([(3.55, 3.75, .03), (3.55, 3.75, .36)], .03, '#77858f')
    p.box(3.31, 3.5, .36, .48, .48, .1, '#ff7a4d', r=.045, seg=3)
    person(p, 3.55, 3.77, .42, .98, top='#ffc53d', legs='#3a5fa8', hair='#33262b', turn=118, sit=True)
    out.append(p)
    p = Part('bike')
    a, b, z = (4.7, .62, .33), (5.55, .62, .33), .33
    for w in (a, b):
        p.ring(*w, .3, .032, '#39404f', rot=(90, 0, 0), n=32)
        p.ring(*w, .265, .012, '#dfe7ee', rot=(90, 0, 0), n=32)
        for t in range(4):
            q = t * math.pi / 4
            p.tube([(w[0] + .26 * math.cos(q), .62, z + .26 * math.sin(q)), (w[0] - .26 * math.cos(q), .62, z - .26 * math.sin(q))], .005, '#dfe7ee', n=5)
    c = '#ff5d5d'
    p.tube([a, (4.93, .62, .74), (5.36, .62, .76), (5.06, .62, .3), a], .024, c)
    p.tube([(4.93, .62, .74), (5.06, .62, .3)], .024, c)
    p.tube([b, (5.34, .62, .92)], .024, c)
    p.tube([(5.34, .42, .96), (5.34, .82, .96)], .02, '#39404f')
    p.tube([(4.93, .62, .74), (4.91, .62, .84)], .018, '#dfe7ee')
    p.box(4.79, .55, .83, .26, .14, .06, '#39404f', r=.03)
    p.box(5.5, .46, .72, .26, .32, .2, '#ffd089', r=.03)
    out.append(p)
    p = Part('greens')
    plant(p, 5.45, 4.0 - .4, 0, 1.35, pot='#ffffff')
    plant(p, .42, 3.0, 0, 1.05, pot='#ffc53d')
    out.append(p)
    p = Part('cat')
    cat(p, 2.75, .72, 0, turn=40)
    out.append(p)
    return out


# ── 40–65: afternoon ──

def m_island(at=(0, 0, 0)):
    p = Part('island', at)
    p.box(1.75, 1.95, 0, 1.55, .8, .92, '#2f9e6e', r=.045)
    for i in range(3):
        p.box(1.8 + i * .5, 1.915, .1, .46, .05, .74, '#45b683', r=.025)
        p.box(1.94 + i * .5, 1.89, .7, .18, .03, .03, '#fff', r=.01)
    p.box(1.68, 1.86, .92, 1.7, .98, .08, '#fffaf0', r=.035)
    p.box(3.3, 1.98, .7, 1.35, .74, .07, '#e9a55d', r=.03)       # family table slides out
    for y in (2.06, 2.6):
        p.cyl(4.52, y, 0, .035, .7, '#fffaf0')
    p.box(1.95, 2.3, 1.0, .5, .3, .03, '#c98645', r=.015)
    p.ball(2.2, 2.45, 1.07, .13, '#f0b35a', s=(1.35, .75, .62))
    p.lathe(2.85, 2.4, 1.0, [(.06, 0), (.17, .07), (.19, .1), (.16, .09)], '#fff')
    for i, c in enumerate(('#ff5d5d', '#ff8a4c', '#ffc53d', '#8fd14f')):
        p.ball(2.85 + .075 * math.cos(i * 1.57), 2.4 + .075 * math.sin(i * 1.57), 1.13, .066, c)
    for x, y in ((3.62, 2.2), (3.62, 2.5), (4.2, 2.2), (4.2, 2.5)):
        p.cyl(x, y, .77, .1, .018, '#fff')
        p.cyl(x, y, .785, .062, .02, '#ff8a4c' if y < 2.3 else '#8fd14f')
    p.cyl(3.92, 2.36, .77, .045, .1, '#54c7ff')
    return p


def m_tallcab(at=(0, 0, 0)):
    p = Part('tallcab', at)
    x, y, w = 2.72, BY - .58, .6
    cs = (('#2f9e6e', '#ffc53d', '#2f9e6e'), ('#fffaf0', '#2f9e6e', '#ff8a4c'), ('#2f9e6e', '#fffaf0', '#2f9e6e'))
    for i in range(3):
        p.box(x + i * w, y + .04, .06, w - .01, .5, 2.8, '#fff3dc', r=.02)
        z = .1
        for h, c in zip((1.02, .74, .92), cs[i]):
            if i == 1 and h == .74:       # open niche with books
                p.box(x + i * w + .03, y + .03, z, w - .07, .03, h - .03, '#c98645', r=.01)
                books(p, x + i * w + .06, y - .02, z + .02, 7, .34, .1)
                p.box(x + i * w + .03, y - .03, z + .4, w - .07, .12, .025, '#fff', r=.008)
                p.ball(x + i * w + .17, y + .0, z + .5, .075, '#ff5d5d')
                p.box(x + i * w + .32, y - .02, z + .43, .15, .06, .2, '#54c7ff', r=.02)
            else:
                p.box(x + i * w + .015, y - .01, z, w - .04, .06, h - .03, c, r=.03)
                p.box(x + i * w + (.06 if i % 2 else w - .12), y - .035, z + h / 2 - .1, .032, .03, .2, '#fff' if c != '#fffaf0' else '#2f9e6e', r=.01)
            z += h
    p.box(x, y + .02, .0, w * 3 - .01, .5, .07, '#4b5568', r=.01)
    return p


def m_partition(at=(0, 0, 0)):
    p = Part('partition', at)
    y = 1.72
    p.box(.1, y, 0, 1.3, .12, .08, '#fffaf0', r=.03)
    p.box(.1, y, 1.22, 1.3, .12, .08, '#fffaf0', r=.03)
    cols = ('#ffc53d', '#ff8a4c', '#54c7ff', '#8fd14f', '#ff9fb0')
    for i in range(5):
        p.box(.13 + i * .252, y + .02, .06, .225, .08, 1.18, cols[i], r=.035, seg=3)
        p.cyl(.243 + i * .252, y - .0, .45 + (i * .37) % .55, .062, .12, '#fffaf0', axis='Y', bev=.02)
    for x in (.12, 1.32):
        p.cyl(x + .04, y + .06, 1.3, .055, .05, '#dfe7ee')
    return p


def family():
    out = []
    p = Part('counter')
    counter(p, .16, 2.4, '#fffaf0', '#e9a55d', handle='#2f9e6e')
    y = BY - .36
    p.box(1.5, y - .22, .905, .74, .46, .025, '#2b3245', r=.02, rough=.3)
    for x in (1.68, 2.06):
        p.ring(x, y, .935, .1, .012, '#ff7a4d', glow=1.2, n=20, k=6)
    p.lathe(2.06, y, .94, [(.15, 0), (.17, .02), (.17, .2), (.16, .21)], '#ffc53d', coat=.6, rough=.3)
    p.ball(2.06, y, 1.15, .16, '#ffc53d', s=(1, 1, .25), coat=.6, rough=.3)
    p.box(.36, y - .17, .895, .6, .36, .025, '#dfe7ee', r=.02, rough=.3)
    p.tube([(.66, y + .22, .9), (.66, y + .22, 1.14), (.66, y + .06, 1.14), (.66, y + .06, 1.08)], .018, '#c6d2db', rough=.3)
    for x, r, c in ((.42, .12, '#ff8a4c'), (.76, .1, '#2f9e6e'), (1.06, .09, '#ff5d5d')):
        pan(p, x, 1.44 + r * .2, r, c)
    p.box(1.42, BY - .4, 1.95, .9, .34, .3, '#fffaf0', r=.04)
    p.box(1.62, BY - .32, 2.2, .5, .26, .72, '#fffaf0', r=.03)
    y = cube(p, .24, 1.98, 1.1, .46, '#2f9e6e')
    for i, c in enumerate(('#ffc53d', '#ff8a4c', '#fff', '#54c7ff')):
        p.cyl(.4 + i * .25, y + .15, 2.01, .08, .2 + .04 * (i % 2), c)
        p.cyl(.4 + i * .25, y + .15, 2.21 + .04 * (i % 2), .084, .03, '#c98645')
    out.append(p)
    out.append(m_tallcab())
    p = Part('playmat')
    cols = ('#ffc53d', '#ff9fb0', '#8fd14f', '#54c7ff')
    for i in range(3):
        for j in range(3):
            p.box(.16 + i * .52, .12 + j * .5, 0, .51, .49, .03, cols[(i + j * 2) % 4], r=.012, seg=1)
    out.append(p)
    out += [m_partition(), m_island()]
    p = Part('stools')
    stool(p, 2.0, 1.55, '#ff8a4c', .64)
    stool(p, 2.55, 1.55, '#ffc53d', .64)
    for x in (3.6, 4.2):
        p.box(x - .2, 1.48, .4, .42, .4, .07, '#ff8a4c', r=.03)
        p.box(x - .2, 1.44, .44, .42, .07, .46, '#ff8a4c', r=.03)
        for ax in (-.15, .17):
            for ay in (1.53, 1.83):
                p.tube([(x + ax, ay, .4), (x + ax, ay, .02)], .02, '#fffaf0', n=8)
    out.append(p)
    p = Part('tent')
    a = Vector((.62, .62, 1.18))
    base = [(.18, .2), (1.06, .2), (1.06, 1.04), (.18, 1.04)]
    for x, yy in base:
        t = Vector((x, yy, .03))
        p.tube([t, a + (a - t) * .14], .02, '#c98645')
    m1, m2 = mat('#fffaf0'), mat('#ff8a4c')
    for i in range(4):
        q, r = Vector((*base[i], .03)), Vector((*base[(i + 1) % 4], .03))
        steps = 6
        for s in range(steps):
            if i == 1 and s in (2, 3):
                continue
            t = bmesh.new()
            u, v = q.lerp(r, s / steps), q.lerp(r, (s + 1) / steps)
            f = [t.verts.new(c) for c in (u, v, a)]
            t.faces.new(f)
            t.faces.new([t.verts.new(c) for c in (u, a, v)])
            p._add(t, m1 if s % 2 else m2, Matrix())
    out.append(p)
    p = Part('toys')
    for i, (x, yy, z, c) in enumerate(((1.42, .3, .03, '#ff5d5d'), (1.6, .3, .03, '#54c7ff'), (1.51, .3, .19, '#ffc53d'))):
        p.box(x, yy, z, .16, .16, .16, c, r=.02)
    p.ball(1.95, .5, .17, .17, '#ff9fb0')
    p.ring(1.95, .5, .17, .168, .012, '#fff', rot=(20, 40, 0))
    x = 2.35
    for i, c in enumerate(('#ff5d5d', '#ffc53d', '#8fd14f')):
        p.box(x + i * .3, .25, .07, .24, .16, .13 + (.1 if i == 0 else 0), c, r=.025)
        for sx in (.05, .19):
            p.cyl(x + i * .3 + sx, .235, .055, .052, .19, '#39404f', axis='Y')
        if i:
            p.tube([(x + i * .3 - .07, .33, .11), (x + i * .3 + .02, .33, .11)], .014, '#39404f', n=6)
    p.cyl(x + .05, .33, .3, .035, .09, '#39404f')
    out.append(p)
    p = Part('parents')
    person(p, 5.08, 2.3, 0, 1.12, top='#ff5d5d', legs='#3a5fa8', hair='#5a3524', style='bun', turn=-62)
    person(p, 2.75, 3.12, 0, 1.18, top='#3a7bd5', legs='#39404f', hair='#2d2527', turn=-15, glasses=True)
    out.append(p)
    p = Part('kids')
    person(p, 1.62, 1.0, 0, .74, top='#ffc53d', legs='#ff5d5d', hair='#5a3524', style='tails', turn=35)
    person(p, 4.2, 1.72, .5, .74, top='#8fd14f', legs='#3a5fa8', hair='#2d2527', turn=180, sit=True)
    out.append(p)
    p = Part('greens')
    plant(p, 5.45, 3.6, 0, 1.5, pot='#ff8a4c')
    plant(p, 5.5, .6, 0, 1.0, pot='#fffaf0')
    out.append(p)
    return out


# ── 65+: night ──

def m_handrail(at=(0, 0, 0)):
    p = Part('handrail', at)
    y, z = BY - .2, 1.0
    p.tube([(2.62, y, z), (4.62, y, z)], .042, '#e9a55d')
    p.box(2.62, y - .015, z - .062, 2.0, .03, .024, '#ffc84d', r=.008, seg=1, glow=5)
    for x in (2.72, 3.6, 4.5):
        p.tube([(x, y, z), (x, BY - .07, z + .1), (x, BY - .07, R1 + .04)], .026, '#fff6e0')
        p.box(x - .06, BY - .1, R1 - .02, .12, .08, .16, '#fff6e0', r=.02)
    return p


def m_guard(at=(0, 0, 0)):
    p = Part('guard', at)
    x, y = 2.72, 2.72
    p.box(x + .02, y + .02, .06, .96, .5, .46, '#c98b5e', r=.05, seg=3)
    p.box(x, y, .5, 1.0, .54, .07, '#e9b98a', r=.03)
    for i in range(2):
        p.box(x + .06 + i * .45, y - .005, .12, .42, .04, .34, '#d79c6e', r=.03)
        p.ball(x + .27 + i * .45, y - .02, .3, .028, '#fff6e0')
    for cx in (x, x + 1.0):
        for cy in (y, y + .54):
            p.ball(cx, cy, .535, .085, '#ff8a4c', s=(1, 1, .85))
            p.cyl(cx, cy, .06, .06, .47, '#ff8a4c', bev=.03)
    p.lathe(x + .22, y + .3, .57, [(.07, 0), (.1, .05), (.06, .14), (.03, .17)], '#54c7ff')
    for i in range(4):
        p.ball(x + .22 + .06 * math.cos(i * 1.6), y + .3 + .06 * math.sin(i * 1.6), .8 + .03 * (i % 2), .055, ('#ff9fb0', '#ffc53d')[i % 2])
    p.box(x + .52, y + .16, .57, .3, .15, .19, '#ff5d5d', r=.05, seg=3)
    p.cyl(x + .61, y + .15, .665, .05, .02, '#fff3dc', axis='Y', bev=.005)
    p.box(x + .7, y + .145, .63, .08, .02, .07, '#fff3dc', r=.008)
    return p


def m_panel(at=(0, 0, 0)):
    p = Part('panel', at)
    x = 3.05
    p.box(x, BY - .16, 1.88, 1.05, .1, .52, '#fff6e0', r=.05, seg=3)
    p.box(x + .07, BY - .175, 2.18, .5, .03, .15, '#8dffb0', r=.02, glow=5)
    p.cyl(x + .82, BY - .19, 2.14, .13, .05, '#ff5d5d', axis='Y', bev=.02, glow=.7)
    p.cyl(x + .82, BY - .2, 2.14, .06, .03, '#ffd3d3', axis='Y', bev=.01, glow=.8)
    for i, c in enumerate(('#54c7ff', '#ffc53d', '#8fd14f')):
        p.box(x + .09 + i * .17, BY - .18, 1.95, .13, .03, .15, c, r=.02, glow=.5)
    return p


def senior():
    out = []
    p = Part('rug')
    p.box(3.05, .55, 0, 2.3, 1.7, .028, '#c36a8c', r=.012)
    p.box(3.17, .67, .01, 2.06, 1.46, .026, '#e79ab2', r=.012)
    out.append(p)
    p = Part('bed')
    p.box(.08, 3.05, .02, .14, 1.62, 1.15, '#c98b5e', r=.06, seg=4)
    p.box(.14, 3.1, .16, 2.15, 1.52, .22, '#d79c6e', r=.05, seg=3)
    for x, y in ((.3, 3.2), (2.1, 3.2), (2.1, 4.5)):
        p.cyl(x, y, 0, .05, .18, '#8a5a3c')
    p.box(.18, 3.13, .34, 2.08, 1.46, .24, '#fffaf0', r=.09, seg=4)
    p.box(.86, 3.08, .4, 1.45, 1.56, .23, '#5a6ff0', r=.095, seg=4)
    p.box(.8, 3.08, .46, .32, 1.56, .19, '#ffe9b8', r=.085, seg=4)
    for y in (3.28, 3.92):
        p.box(.24, y, .5, .42, .55, .2, '#ffffff', r=.09, seg=4, rot=(0, -12, 0))
    cat(p, 1.75, 3.62, .6, turn=20, sleep=True)
    out.append(p)
    out.append(m_handrail())
    out.append(m_panel())
    p = Part('shelf')
    y = cube(p, .3, 2.0, .95, .44, '#e9b98a')
    for i, (c, h) in enumerate((('#ff9fb0', .24), ('#8fd14f', .3), ('#ffc53d', .22))):
        p.box(.38 + i * .28, y + .1, 2.03, .22, .03, h, '#fff6e0', r=.012)
        p.box(.405 + i * .28, y + .092, 2.055, .17, .02, h - .05, c, r=.006, seg=1)
    y = cube(p, 1.45, 2.0, .72, .44, '#fff6e0')
    books(p, 1.5, y + .05, 2.03, 7, .28)
    out.append(p)
    p = Part('path')                        # guide lights from the bed to the door
    for i in range(7):
        t = i / 6
        x = 2.55 + 2.55 * t
        y = 3.55 + .75 * t ** 1.6
        p.cyl(x, y, 0, .085, .025, '#ffb938', glow=2.2, bev=.008)
        p.ring(x, y, .008, .1, .014, '#fff6e0', n=20, k=6)
    out.append(p)
    out.append(m_guard())
    p = Part('armchair')
    p.base = Matrix.Translation((4.55, 1.45, 0)) @ Matrix.Rotation(math.radians(-38), 4, 'Z')
    c, c2 = '#2f9e8e', '#46b8a6'
    p.box(-.45, -.4, .12, .9, .85, .28, c, r=.1, seg=4)
    p.box(-.45, .22, .2, .9, .27, .82, c, r=.12, seg=4)
    for x in (-.5, .28):
        p.box(x, -.4, .14, .22, .82, .48, c, r=.1, seg=4)
    p.box(-.28, -.4, .36, .56, .64, .16, c2, r=.07, seg=4)
    for x in (-.34, .34):
        for y in (-.28, .3):
            p.cyl(x, y, 0, .035, .14, '#8a5a3c')
    person(p, 0, -.02, .5, 1.0, top='#ff8a4c', legs='#6b5b95', hair='#eceaf4', style='bun', sit=True, glasses=True)
    p.box(-.1, -.36, .66, .2, .02, .15, '#ffe9b8', r=.008, rot=(-35, 0, 0))
    out.append(p)
    p = Part('floorlamp')
    p.cyl(5.5, 1.95, 0, .2, .04, '#fff6e0', bev=.015)
    p.tube([(5.5, 1.95, .03), (5.5, 1.95, 1.5)], .02, '#fff6e0')
    p.lathe(5.5, 1.95, 1.42, [(.27, 0), (.25, .03), (.17, .33), (.16, .34)], '#ffc46a', glow=1.5)
    out.append(p)
    p = Part('ottoman')
    p.cyl(3.6, .95, .05, .27, .28, '#ffc53d', bev=.08, n=28)
    p.ring(3.6, .95, .2, .272, .014, '#ff8a4c')
    out.append(p)
    p = Part('walker')
    person(p, 4.12, 3.95, 0, 1.14, top='#5a6ff0', legs='#4b4f6b', hair='#f2f0f8', turn=-62)
    p.tube([(4.36, 3.72, .02), (4.36, 3.72, .62), (4.3, 3.76, .68), (4.24, 3.8, .64)], .02, '#c98645')
    out.append(p)
    p = Part('greens')
    plant(p, 5.6, 3.55, 0, 1.25, pot='#ffc53d', leaf='#2f8f6b', leaf2='#4fae7f')
    plant(p, .42, .6, 0, 1.45, pot='#fff6e0', leaf='#2f8f6b', leaf2='#4fae7f')
    out.append(p)
    p = Part('chest')
    p.box(.1, 1.35, .06, .5, 1.3, .62, '#c98b5e', r=.05, seg=3)
    p.box(.08, 1.32, .66, .55, 1.36, .06, '#e9b98a', r=.03)
    for i in range(2):
        for j in range(2):
            p.box(.57, 1.4 + i * .61, .13 + j * .26, .05, .58, .23, '#d79c6e', r=.025)
            p.ball(.635, 1.69 + i * .61, .245 + j * .26, .028, '#fff6e0')
    p.box(.2, 1.55, .72, .22, .4, .26, '#8a5a3c', r=.05, seg=3)
    p.box(.41, 1.6, .77, .02, .18, .16, '#ffe9b8', r=.008, glow=1)
    out.append(p)
    p = Part('nightlamp')
    p.lathe(.32, 2.35, .72, [(.09, 0), (.03, .03), (.03, .16)], '#fff6e0')
    p.lathe(.32, 2.35, .86, [(.16, 0), (.1, .2), (.095, .2)], '#ffc46a', glow=1.6)
    out.append(p)
    return out


STAGES = {k: (lambda f=f, k=k: [skydeco(k)] + f()) for k, f in (('starter', starter), ('family', family), ('senior', senior))}
