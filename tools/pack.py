import json,base64,io,os
OUT=os.environ.get('OTTAM_OUT','..')
from PIL import Image
L=json.load(open('layers.json'));b=io.BytesIO();Image.open('atlas.png').save(b,'WEBP',quality=82,method=5,alpha_quality=90)
o="// Photo textures. Each layer holds a colour picture and a second one with surface bumps and roughness.\n// Built from CC0 photographs (Poly Haven, ambientCG) and the MIT-licensed EZ-Tree leaves and bark.\nconst PHOTOS = {\n  leaves: 'data:image/webp;base64,"+base64.b64encode(b.getvalue()).decode()+"',\n  layers: [\n"+''.join('    '+json.dumps(l)+',\n' for l in L)+"  ],\n};\nconst PH = Object.fromEntries(PHOTOS.layers.map((l, i) => [l.name, i]));\n"
open(OUT+'/photos.js','w').write(o);print(len(o)//1024,'KB')
