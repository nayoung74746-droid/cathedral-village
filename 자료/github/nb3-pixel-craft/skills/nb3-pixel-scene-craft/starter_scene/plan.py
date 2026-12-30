"""Heron Mill: the numbers that the 3D model, the placing of the sprites and the movement share."""
NAME = 'Heron Mill'
W, H = 640, 360                          # a whole scene: 1920, 1080
CX, CY = -1.0, 1.0                       # this point of the ground (z = 0) sits in the middle of the picture
YARD, TER, LOW = 0.0, 1.0, -.9           # three heights: yard, garden terrace, water. Never one flat floor

MILL = (-2.7, -3.9, 1.9, 1.1)            # its walls: x0, y0, x1, y1
WHEEL = (2.62, -1.35, .42)               # middle of the water wheel; it turns round an axis along x
PADDLES, STEPS = 12, 6                   # after STEPS pictures the wheel has gone on by one paddle: the loop closes
LAMPS = [(.75, -7.9, YARD), (1.25, 3.75, YARD)]

# the shore, from the front to the back: left of it the yard, right of it the water
YARD_EDGE = [(.3, -40), (.6, -15), (1.3, -12.4), (.7, -10.4), (1.7, -8.6), (1.5, -6.4), (1.9, -4.4), (1.9, 3.0), (1.6, 5.2), (2.2, 8), (1.7, 12), (2, 40)]
BANK_EDGE = [(60, -3), (14, -2.2), (11.4, -1.5), (9.6, .1), (8.2, 1.8), (6.6, 3.2), (5.5, 5.4), (5.9, 8.2), (5.2, 12), (5.4, 40)]
# flower beds: line, width, ground, plants with their share of the length (lav rose warm cool white hyd)
BEDS = [([(-2.55, -4.42), (-1.75, -4.42)], .62, YARD, [('hyd', 1.0)]),
        ([(.35, -4.42), (1.45, -4.42)], .62, YARD, [('rose', 1.0), ('lav', .8)]),
        ([(-6.5, -4.7), (-6.5, 1.5)], .85, TER, [('lav', 1.4), ('white', 1.0), ('warm', 1.8), ('rose', 1.6), ('cool', 1.2)])]
