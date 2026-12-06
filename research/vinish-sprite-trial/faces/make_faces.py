#!/usr/bin/env python3
"""Hand-drawn 1x pixel face sets A and B for route B (face = features only, transparent elsewhere; skin comes from the render).
Colours are all taken from the H20 baseline sprite palette (smith_master_front_1x.png) - no new colours.
Each set: front (S, 15x10) and side_right (E, 8x10; W = horizontal mirror of E, done by stamp_faces.py).
Anchor = pixel (side_right anchor x=8 is 1 px outside the 8-px canvas on purpose: pulls the art 1 px inside the head silhouette) of the art that lands on frames.json face_anchor (point on the head front between eyes and mouth).
Placement is provisional: re-tune after the real renders arrive.
"""
import json, os
from PIL import Image
K='#0d0c0a'  # outline / eyes
B='#27241f'  # brow (H20 hair dark)
M='#4f2a17'  # mouth
R='#7d1d2f'  # lip red / blush strong (H20 sash red)
L='#865439'  # blush / soft shade (H20 skin shade)
W_='#fdfdfb' # eye highlight
PAL={'K':K,'B':B,'M':M,'R':R,'L':L,'W':W_}
SETS={
 'A':{  # 'calm' : dot eyes, flat brows, small mouth  (closest to H20 front face)
  'front':{'anchor':(7,5),'rows':[
   '..BBB.....BBB..',
   '...............',
   '...KK.....KK...',
   '...KK.....KK...',
   '...KK.....KK...',
   '...............',
   '...............',
   '......MMM......',
   '...............',
   '...............']},
  'side_right':{'anchor':(8,5),'rows':[
   '...BBB..',
   '........',
   '....K...',
   '....K...',
   '....K...',
   '........',
   '........',
   '......MM',
   '........',
   '........']}},
 'B':{  # 'gentle' : smiling arc eyes, angled brows, blush, small smile
  'front':{'anchor':(7,5),'rows':[
   '...............',
   '...BB.....BB...',
   '..B.........B..',
   '...K.......K...',
   '..K.K.....K.K..',
   '...............',
   '.LL.........LL.',
   '.....M...M.....',
   '......MMM......',
   '...............']},
  'side_right':{'anchor':(8,5),'rows':[
   '........',
   '....BB..',
   '...B....',
   '....K...',
   '...K.K..',
   '........',
   '...L....',
   '.....M.M',
   '......M.',
   '........']}},
}
def hexrgb(h): return tuple(int(h[i:i+2],16) for i in (1,3,5))
def draw(rows):
    h=len(rows); w=len(rows[0]); im=Image.new('RGBA',(w,h),(0,0,0,0))
    for y,r in enumerate(rows):
        assert len(r)==w
        for x,ch in enumerate(r):
            if ch!='.': im.putpixel((x,y),hexrgb(PAL[ch])+(255,))
    return im
here=os.path.dirname(os.path.abspath(__file__)); man={'palette':PAL,'sets':{}}
sheet=Image.new('RGBA',(15+8+6,10*2+4),(205,148,118,255))   # skin-coloured backdrop for preview
for si,(name,s) in enumerate(SETS.items()):
    man['sets'][name]={}
    for kind,d in s.items():
        im=draw(d['rows']); fn=f'face_{name}_{kind}.png'; im.save(os.path.join(here,fn))
        man['sets'][name][kind]={'file':fn,'size':list(im.size),'anchor':list(d['anchor'])}
        sheet.alpha_composite(im,(1 if kind=='front' else 17, 2+si*12))
json.dump(man,open(os.path.join(here,'faces.json'),'w'),indent=1)
sheet.resize((sheet.width*16,sheet.height*16),Image.NEAREST).convert('RGB').save(os.path.join(here,'faces_preview@16x.png'))
print('ok',list(man['sets']))
