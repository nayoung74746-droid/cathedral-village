"""The words for the prop painter: one frame for all cards, so that every object of a world comes from the same hand.

  text(what, things, grid, style)     what: the place these things belong to; things: every thing with its materials, row by row from left to right;
                                      grid: squares across the whole picture; style: what a second picture shows, a piece of finished art of the same world
"""
FRAME = '''Pixel art game props for one cosy game world. Image 1 shows %(what)s as plain shapes from a 3D model: it gives the place, the size, the outline and the viewing angle of every prop.%(second)s
Redraw ONLY the things from image 1 as separate isolated props, in the same 2:1 isometric view, each at the same size and in exactly the same place in the frame as in image 1, on a plain flat #FF00FF background. Nothing added between them, no ground, no shadows on the background.
%(craft)s: clean dark coloured 1-pixel outline (never pure black), light 1-pixel highlight edges on the upper left, 3 to 4 flat tones per material with clear shapes, real materials that one can name, no blur, no gradients, no noise, no dithering. Where image 1 is a plain block, invent the fine construction a real one would have, but keep its outline.
The props, row by row from left to right: %(things)s
Neutral morning daylight from the upper left. One consistent square pixel grid, %(grid)d squares wide over the whole picture, large crisp square pixels, exactly the same pixel size as in %(size)s, do not add finer detail than one such pixel. No pink or magenta except where named. No text, no letters, no people.'''


def text(what, things, grid=512, style=''):
    return FRAME % dict(what=what, things=things, grid=grid, size='both images' if style else 'image 1',
                        second=' Image 2 is %s: match its craft exactly, as if the same artist drew everything.' % style if style else '',
                        craft='Craft exactly as in image 2' if style else 'Craft of careful hand-drawn pixel art')
