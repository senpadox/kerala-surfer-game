"""Downloads the free libraries the builders start from, into $OTTAM_SRC (default ./sources). Nothing here is needed to play."""
import os,re,json,glob,base64,subprocess,tarfile,io
from concurrent.futures import ThreadPoolExecutor
SRC=os.environ.get('OTTAM_SRC','sources');J=os.path.join
def curl(u):return subprocess.run(['curl','-sfL','--retry','3','-m','90',u],capture_output=True,check=True).stdout
def save(u,p):
    if not os.path.exists(p):os.makedirs(os.path.dirname(p),exist_ok=True);d=curl(u);open(p,'wb').write(d)
def many(jobs):
    with ThreadPoolExecutor(8) as x:list(x.map(lambda a:save(*a),jobs))
for f,d in(('sources-bodies.txt','mh/d'),('sources-motion.txt','cmu/b')):many([(u,J(SRC,d,os.path.basename(u))) for u in dict((os.path.basename(u),u) for u in open(f).read().split()).values()])
N=J(SRC,'net')
def npm(name,into):
    if os.path.isdir(J(N,into)):return
    u=json.loads(curl('https://registry.npmjs.org/'+name.replace('/','%2f')+'/latest'))['dist']['tarball'];tarfile.open(fileobj=io.BytesIO(curl(u))).extractall(J(N,into),filter='data')
npm('aframe-enviropacks','env');npm('@dgreenheck/ez-tree','ez')
os.makedirs(J(N,'ezt'),exist_ok=True);n=0
for f in sorted(glob.glob(J(N,'ez/package/build/*.umd.js')))+sorted(glob.glob(J(N,'ez/package/build/*.es.js'))):
    for m in re.finditer(r'(\w+)?\s*=?\s*"data:image/(\w+);base64,([A-Za-z0-9+/=]{2000,})"',open(f,errors='ignore').read()):open(J(N,f'ezt/{n:02d}_{m[1]}.{m[2]}'),'wb').write(base64.b64decode(m[3]));n+=1
many([('https://raw.githubusercontent.com/BabylonJS/Assets/master/meshes/TrafficCone/'+f,J(N,'got',f)) for f in('asphalt_02_diff_1k.jpg','asphalt_02_rough_1k.jpg')])
api=lambda n:json.loads(curl('https://api.polyhaven.com/files/'+n))
for n in 'red_laterite_soil_stones coast_sand_01 palm_tree_bark clay_roof_tiles_03 painted_plaster_wall leafy_grass thatch_roof_angled asphalt_04 green_metal_rust blue_metal_plate rusty_metal_02 rust_coarse_01 metal_plate cliff_side rock_face_03 granite_wall pavement_03 box_profile_metal_sheet forest_leaves_03 painted_metal_shutter'.split():
    d=api(n);many([(d[k]['1k']['jpg']['url'],J(N,'ph',f'{n}_{s}_1k.jpg')) for k,s in(('Diffuse','diff'),('nor_gl','nor'),('Rough','rough'))])
for n in 'grass_medium_01 grass_medium_02 island_tree_02 jacaranda_tree periwinkle_plant'.split():
    many([(v['url'],J(N,'pm2',n+'__'+os.path.basename(k))) for k,v in api(n)['gltf']['1k']['gltf']['include'].items() if 'diff' in k])
css=curl('https://fonts.googleapis.com/css2?family=Baloo+Chettan+2:wght@800').decode();save(re.search(r'https://[^)]+ttf',css)[0],J(N,'baloo.ttf'))
print('sources ready in',SRC)
