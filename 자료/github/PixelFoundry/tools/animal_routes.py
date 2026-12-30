"""Field paths in native map pixels. Ground tracks end at a complete contact cycle."""
from itertools import accumulate
from math import dist


# Each tuple gives travel speed (px/s), endpoint pause (s) and local waypoints.
# Ground animals follow the open track in both directions. Flying and swimming
# animals circulate on a closed curve, including the return from its last point.
TRACKS = {
    'residential': {'small-sheepdog': (32, 1.45, [(0,0), (-43,5), (-94,-3)])},
    'mountain': {'spotted-doe': (39, 2.1, [(0,0), (47,-6), (109,-14)])},
    'orchard': {
        'barred-hen': (16, 1.85, [(0,0), (25,5), (52,0)]),
        'wool-sheep': (22, 2.25, [(0,0), (-42,6), (-84,2)]),
        'field-hare': (37, 1.15, [(0,0), (39,7), (73,4)])},
    'snowfield': {
        'field-hare': (36, 1.55, [(0,0), (36,4), (72,-3)]),
        'timber-wolf': (43, 1.2, [(0,0), (-49,-4), (-103,1)])},
    'harbor': {'sea-gull': (43, 0, [(0,0), (-41,-10), (-93,-4), (-112,11), (-75,23), (-15,19), (19,8)])},
    'storm-watch': {'sea-gull': (47, 0, [(0,0), (35,-11), (85,-7), (108,4), (77,19), (17,24), (-22,12)])},
    'underwater': {
        'coral-seahorse': (12, 0, [(0,0), (-15,-8), (-35,-9), (-45,2), (-35,15), (-12,19), (5,9)]),
        'moon-jelly': (10, 0, [(0,0), (12,-12), (31,-15), (39,-1), (34,17), (13,24), (-5,15)]),
        'tide-octopus': (21, 0, [(0,0), (-30,-7), (-62,0), (-71,13), (-45,22), (-10,17), (12,7)]),
        'abyss-manta': (38, 0, [(0,0), (-37,-13), (-91,-7), (-111,10), (-81,24), (-28,22), (14,12)]),
        'spiral-hermit': (13, 1.55, [(0,0), (22,3), (57,9)])},
    'cavern': {
        'cave-bat': (38, 0, [(0,0), (29,-11), (77,-11), (98,1), (76,18), (37,22), (-9,14)]),
        'longleg-spider': (25, .95, [(0,0), (37,-6), (76,-2)]),
        'basalt-golem': (18, 1.65, [(0,0), (39,3), (80,7)])},
    'ruins': {
        'ossuary-sentinel': (23, 1.45, [(0,0), (-38,9), (-76,15)]),
        'crownroot-colossus': (18, 1.9, [(0,0), (-49,5), (-97,9)])}
}

FALLBACK_STRIDES = {
    'small-sheepdog': 27, 'spotted-doe': 36, 'barred-hen': 16, 'wool-sheep': 21,
    'field-hare': 29, 'timber-wolf': 34, 'sea-gull': 44, 'coral-seahorse': 12,
    'moon-jelly': 12, 'tide-octopus': 19, 'abyss-manta': 60, 'spiral-hermit': 14,
    'cave-bat': 30, 'longleg-spider': 18, 'basalt-golem': 31,
    'ossuary-sentinel': 23, 'crownroot-colossus': 38
}
ELEVATION = {'sea-gull': 22, 'cave-bat': 12}


def circulating(points):
    """Sample a closed Catmull-Rom curve; both engines use the same geometry."""
    result = []
    for i in range(len(points)):
        a,b,c,d = (points[(i+j)%len(points)] for j in (-1,0,1,2))
        for sample in range(6):
            t = sample/6
            result.append([round(.5*(2*v+(w-u)*t+(2*u-5*v+4*w-z)*t*t
                           +(-u+3*v-3*w+z)*t*t*t),3) for u,v,w,z in zip(a,b,c,d)])
    return result+[result[0]]


def apply(maps, records):
    for area, species in TRACKS.items():
        if area not in maps:
            continue
        for obj in maps[area]['objects']:
            animal = obj.get('id')
            if animal not in species:
                continue
            speed, pause, offsets = species[animal]
            record = records[animal]
            move = next(c for c in record['animations'] if c['name']==obj['moveClip'])
            profile = move.get('motionProfile') or record.get('motionProfile', {})
            stride = float(profile.get('stridePixels', FALLBACK_STRIDES[animal]))
            points = [[obj['x']+x, obj['y']+y] for x,y in offsets]
            if pause:
                # Reserve an entire cycle between the two planted poses.
                length = sum(dist(a,b) for a,b in zip(points,points[1:]))
                difference = max(1, round(length/stride))*stride-length
                end, previous = points[-1], points[-2]
                span = dist(previous,end)
                points[-1] = [round(v+(v-p)*difference/span,3) for v,p in zip(end,previous)]
            else:
                points = circulating(points)
                obj['collision'] = [0,0,0,0]
            obj['patrol'] = points
            distances = [dist(a,b) for a,b in zip(points,points[1:])]
            obj['animalMotion'] = {
                'speed': speed, 'pause': pause, 'loop': not bool(pause),
                'stride': stride, 'facing': profile.get('facing','front' if animal in ('moon-jelly','basalt-golem') else 'e'),
                'elevation': ELEVATION.get(animal,0),
                'trackDistances': [0]+[round(s,4) for s in accumulate(distances)]
            }
            if profile.get('restImage'):
                obj['animalMotion']['restImage'] = profile['restImage']
            # A stopped animal uses its actual standing artwork. A locomotion
            # strip in displayClip would keep its legs stepping on the spot.
            obj['displayClip'] = next((c['name'] for c in record['animations'] if c['name']=='idle'), '')
