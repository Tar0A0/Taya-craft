"""Transparent stills of the rooms, framed exactly like the page's 3D view. python stills.py OUT_DIR"""
from scene import *
import rooms

for k in sys.argv[2:] or rooms.STAGES:
    reset()
    mood(k)
    place([rooms.shell(k)] + rooms.STAGES[k]())
    camera((2.9, 2.5, .95), -52, 28, 17, 62)
    shoot(f'{sys.argv[1]}/room-{k}.png', 1400, 1213, int(os.environ.get('SPP', 96)))
