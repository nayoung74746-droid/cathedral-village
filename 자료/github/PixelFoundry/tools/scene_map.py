"""Author the shared review clearing, paths, underplanting and tour in native pixels."""
import json
import math
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
ROADS=[
    (20,[(-32,284),(93,273),(159,232),(193,210),(222,195),(260,186),(281,172),(290,149)]),
    (14,[(220,196),(239,214),(279,225),(317,225),(352,206),(397,193),(445,202),(492,221)]),
    (12,[(277,178),(300,187),(315,205),(310,223)]),
]
TOUR=[[188,213],[218,197],[248,188],[279,178],[308,195],[309,215],[275,225],[233,216]]
CAT_ROUTE=[[364,216],[408,216]]
def dist_segment(x,y,a,b):
    dx,dy=b[0]-a[0],b[1]-a[1]
    frac=max(0,min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy)))
    return math.hypot(x-a[0]-frac*dx,y-a[1]-frac*dy)

def worn_vertex(x,y):
    return int(any(dist_segment(x,y,a,b)<=width for width,points in ROADS for a,b in zip(points,points[1:])))

def build():
    tiles=[]
    for j in range(8):
        for i in range(15):
            mask=sum(worn_vertex((i+dx)*32,(j+dy)*32)<<k for k,(dx,dy) in enumerate([(0,0),(1,0),(0,1),(1,1)]))
            seed=((i+9)*73856093)^((j+15)*19349663)^((i*j+37)*83492791)
            tiles.append(dict(x=i*32,y=j*32,variant=(seed^(seed>>9))%4,worn=mask))
    # A full oak and cottage stage the comparison. A cropped crown near the
    # right foreground frames the view; the walk lane and unique tree stay clear.
    objects=[dict(kind=k,x=x,y=y) for k,x,y in [
        ('tree',78,148),('house',292,162),('tree',503,303),
        ('human',*TOUR[0]),('cat',*CAT_ROUTE[0])]]
    # Bank the foliage in a few contiguous masses. Leave negative space around
    # the occupied path and keep the player's and cat's feet legible.
    low_notes=[('drift',-20,21),('mat',111,18),('drift',369,9),('mat',13,133),
               ('drift',102,117),('mat',358,143),('drift',-9,213),('mat',116,177),
               ('drift',357,229),('mat',445,166),('doorstep',261,164)]
    notes=[
       ('herbs',-14,28),('bloom',18,26),('rush',39,15),('chips',17,40),
       ('scree',110,20),('rush',139,21),('bloom',153,24),('herbs',164,7),
       ('chips',199,15),('bloom',351,24),('rush',369,23),('herbs',390,11),
       ('scree',421,15),('rush',458,19),
       ('rush',5,120),('scree',18,134),('herbs',40,133),('bloom',84,139),
       ('chips',109,144),('rush',126,134),
       ('scree',154,106),('rush',176,103),
       ('bank',353,130),('chips',425,150),('rush',440,134),('bloom',462,126),
       ('bloom',211,150),('rush',200,151),
       ('bank',5,211),('rush',74,226),('chips',86,237),('herbs',-18,233),
       ('scree',9,193),('bloom',45,195),('bloom',96,211),
       ('scree',331,237),('herbs',354,233),('rush',391,238),('bloom',420,230),
       ('scree',443,218),('chips',407,232),
       ('chips',128,188),('bloom',137,176),('rush',151,182),
       ('bloom',318,174),('chips',344,185)]
    details=[dict(type=kind,x=x,y=y) for kind,x,y in low_notes+sorted(notes,key=lambda row:row[2])]
    scene=dict(size=[480,256],tileSize=32,tiles=tiles,details=details,objects=objects,tour=TOUR,catRoute=CAT_ROUTE)
    dest=ROOT/'metadata'
    dest.mkdir(parents=True,exist_ok=True)
    (dest/'scene.json').write_text(json.dumps(scene,indent=2)+'\n',encoding='utf8')
    (dest/'world.js').write_text('window.PF_WORLD='+json.dumps(scene,separators=(',',':'))+';\n',encoding='utf8')

if __name__=='__main__': build()
