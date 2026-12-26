"""Lights, camera and render settings shared by the room bake and the still images."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    MATS.clear()
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.cycles.max_bounces = 6
    s.cycles.sample_clamp_indirect = 6
    s.render.threads_mode = 'FIXED'
    s.render.threads = int(os.environ.get('THREADS', 4))
    s.view_settings.view_transform = 'Standard'
    s.world = bpy.data.worlds.new('w')
    return s


def light(kind, loc, target, power, color, size=1.0):
    d = bpy.data.lights.new(kind, kind)
    d.energy, d.color = power, lin(color)[:3]
    if kind == 'SUN':
        d.angle = size
    elif kind == 'AREA':
        d.size = size
    else:
        d.shadow_soft_size = size
    o = bpy.data.objects.new(kind, d)
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.collection.objects.link(o)
    return o


def world(color, strength):
    w = bpy.context.scene.world
    w.use_nodes = True
    n = w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground')
    n.inputs[0].default_value = lin(color)
    n.inputs[1].default_value = strength


def mood(k):
    if k == 'starter':
        world('#d7ecff', .62)
        light('SUN', (5.5, -4.5, 7.5), (2.2, 3, 0), 2.7, '#fff1d6', .12)
    elif k == 'family':
        world('#fff0dc', .62)
        light('SUN', (7.5, -3.5, 5.6), (2, 3, 0), 2.7, '#ffdcae', .14)
    else:
        world('#8b93ff', .42)
        light('SUN', (5, -5, 8), (2.5, 3, 0), .7, '#b4bdff', .3)
        light('POINT', (5.5, 1.95, 1.52), (0, 0, 0), 150, '#ffb255', .2)
        light('POINT', (.32, 2.35, 1.0), (0, 0, 0), 55, '#ffb255', .12)
        light('AREA', (3.6, 4.72, .9), (3.6, 4.6, 0), 26, '#ffc25e', 1.6)


def camera(target, azim, elev, dist, lens=60):
    d = bpy.data.cameras.new('cam')
    d.lens = lens
    o = bpy.data.objects.new('cam', d)
    a, e = math.radians(azim), math.radians(elev)
    t = Vector(target)
    o.location = t + Vector((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e))) * dist
    o.rotation_euler = (t - o.location).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.collection.objects.link(o)
    bpy.context.scene.camera = o
    return o


def shoot(path, w, h, samples=96, alpha=True):
    s = bpy.context.scene
    s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = w, h, 100
    s.cycles.samples = samples
    s.cycles.use_denoising = True
    s.render.film_transparent = alpha
    s.render.image_settings.file_format = 'PNG'
    s.render.image_settings.color_mode = 'RGBA' if alpha else 'RGB'
    s.render.filepath = path
    bpy.ops.render.render(write_still=True)


NO_SHADOW = ('floorlamp', 'nightlamp', 'skydeco')


def place(parts):
    """Turn parts into objects; lamp shades let their own light out."""
    out = []
    for p in parts:
        o = p.done()
        o.visible_shadow = o.name not in NO_SHADOW
        out.append(o)
    return out
