"""In-hand native cels. Origin is the character hand, stored per item."""
from pathlib import Path
import json
from PIL import Image
ROOT=Path(__file__).resolve().parents[1]
CELS={
'copper-can':(['....mmmmm......','...mh...sm.....','...hm...ss...hl','..hhmmmhm...lhm','..mhlooolm.lhm.','hhmhollolmmhm..','sshlllolomhs...','..molllllms....','..smolloms.....','...smhhms......','....ssss.......'],{'m':'875538','s':'57403a','h':'da9157','l':'c47646','o':'edb675'},[5,1]),
'willow-rod':(['...................sl.','.................lh..l','...............lh....l','..............hs.....l','............lh......l.','...........hs.......l.','.........lh.........l.','........hs.........l..','.......hm..........l..','.....lms...........r..','....hms............w..','...hms.............r..','..hms.................','.mms..................','ms....................'],{'s':'5c4638','m':'85552d','h':'c99a59','l':'a39973','r':'bf583f','w':'efe1bc'},[2,12])}
def build():
    for id,(rows,pal,point) in CELS.items():
        im=Image.new('RGBA',(max(map(len,rows)),len(rows)))
        for y,row in enumerate(rows):
            for x,v in enumerate(row):
                if v in pal:im.putpixel((x,y),(*bytes.fromhex(pal[v]),255))
        dest=ROOT/'library'/id;im.save(dest/'equipped.png')
        p=dest/'asset.json';a=json.loads(p.read_text(encoding='utf8'))
        a['equipped']={'image':'library/'+id+'/equipped.png','grip':point}
        p.write_text(json.dumps(a,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
if __name__=='__main__':build()

