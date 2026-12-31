"""장작 바닥판: 불빛 하나씩 따로 켠 경로추적 그림(기저)을 만든다. 매 프레임 밝기는 불꽃 계산에서 나온다.
사용: plate.py <cam> <scale> <spp> [처음 끝]"""
import bpy, numpy as np, json, sys, os, time, math
from mathutils import Vector, Matrix
cam,scale,spp=sys.argv[1],float(sys.argv[2]),int(sys.argv[3]); rngs=[int(x) for x in sys.argv[4:6]] if len(sys.argv)>5 else [0,999]
cfg=json.load(open(os.environ.get('SCENE','scene/scene.json'))); c=cfg['cams'][cam]
out=f"plates/{cam}_{int(1080*scale)}"; os.makedirs(out,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene
gs=[np.load(cfg.get('geo','scene/geo.npz'))]+([np.load(f"scene/{c['extra']}.npz")] if c.get('extra') else []); names=sorted((k.split('|')[0],i) for i,z in enumerate(gs) for k in z.files if k.endswith('|V') and not (i==0 and any(k.startswith(e) for e in c.get('exclude',[]))))
def bbcol(T):
    l=np.arange(390,781,5.);g1=lambda x,m,a,b:np.exp(-.5*((x-m)/np.where(x<m,a,b))**2)
    p=(600/l)**5*(np.exp(1.43878e7/(600*1800))-1)/(np.exp(1.43878e7/(l*T))-1)
    X=(p*(1.056*g1(l,599.8,37.9,31)+.362*g1(l,442,16,26.7)-.065*g1(l,501.1,20.4,26.2))).sum()/21.4;Y=(p*(.821*g1(l,568.8,46.9,40.5)+.286*g1(l,530.9,16.3,31.1))).sum()/21.4;Z=(p*(1.217*g1(l,437,11.8,36)+.681*g1(l,459,26,13.8))).sum()/21.4
    return np.maximum(0,[3.2406*X-1.5372*Y-.4986*Z,-.9689*X+1.8758*Y+.0415*Z,.0557*X-.204*Y+1.057*Z])
tab=np.array([bbcol(T) for T in np.linspace(850,1500,66)])
def ember(E):
    T=np.clip(900+430*np.clip(E,0,1.2),850,1499); x=(T-850)/10; i=x.astype(int); f=(x-i)[:,None]; r=tab[i]*(1-f)+tab[np.minimum(i+1,65)]*f
    return r*np.clip(E*4,0,1)[:,None]*cfg['ember_gain']
def vn(p,s):
    f=np.floor(p).astype(np.int64);d=p-f;d=d*d*(3-2*d);r=0
    H=lambda i,j,k:(np.sin(i*127.1+j*311.7+k*74.7+s*19.19)*43758.5453)%1
    for q in range(8):
        a,b,e=q&1,(q>>1)&1,q>>2;r=r+(d[:,0] if a else 1-d[:,0])*(d[:,1] if b else 1-d[:,1])*(d[:,2] if e else 1-d[:,2])*H(f[:,0]+a,f[:,1]+b,f[:,2]+e)
    return r
NG=cfg['ember_groups']; mats={}
def material(name,emis):
    m=bpy.data.materials.new(name);m.use_nodes=True;n=m.node_tree;b=next(x for x in n.nodes if x.type=='BSDF_PRINCIPLED')
    a=n.nodes.new('ShaderNodeAttribute');a.attribute_name='Col';n.links.new(a.outputs['Color'],b.inputs['Base Color']);b.inputs['Roughness'].default_value=.86
    if 'Specular IOR Level' in b.inputs:b.inputs['Specular IOR Level'].default_value=.28
    if emis:
        e=n.nodes.new('ShaderNodeAttribute');e.attribute_name='Em';n.links.new(e.outputs['Color'],b.inputs['Emission Color']);b.inputs['Emission Strength'].default_value=0;mats[name]=b
    return m
MW=material('wood',True);MS=material('stone',False);emo=[]
for nm,gi in names:
    g=gs[gi];V,F,C,E=g[nm+'|V'],g[nm+'|F'],g[nm+'|C'],g[nm+'|E'];tri=F[:,2]==F[:,3];me=bpy.data.meshes.new(nm);me.vertices.add(len(V));me.vertices.foreach_set('co',V.ravel());nf=len(F);nv=3 if tri.all() else 4;F=F[:,:nv];me.loops.add(nf*nv);me.loops.foreach_set('vertex_index',F.ravel());me.polygons.add(nf);me.polygons.foreach_set('loop_start',np.arange(0,nf*nv,nv,dtype=np.int32));me.update(calc_edges=False)
    me.polygons.foreach_set('use_smooth',np.ones(nf,bool))
    at=me.attributes.new('Col','FLOAT_COLOR','POINT');at.data.foreach_set('color',np.concatenate([C,np.ones((len(C),1),np.float32)],1).ravel())
    hot=E.max()>0
    if hot:
        w=np.stack([vn(V*13+k*7.7,k).astype(np.float32) for k in range(NG)],1);w=np.exp(9*w);w/=w.sum(1,keepdims=True);me.attributes.new('Em','FLOAT_COLOR','POINT');emo.append((me,ember(E).astype(np.float32),w.astype(np.float32)))
    o=bpy.data.objects.new(nm,me);S.collection.objects.link(o);me.materials.append(MW if hot else MS)
del g,gs
cd=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cd);S.collection.objects.link(co);S.camera=co;eye,tg=Vector(c['eye']),Vector(c['target']);co.location=eye;co.rotation_euler=(tg-eye).to_track_quat('-Z','Y').to_euler();cd.sensor_fit='VERTICAL';cd.angle=math.radians(c['fov']);cd.clip_end=100
if c.get('fstop'): cd.dof.use_dof=True;cd.dof.focus_distance=c['focus'];cd.dof.aperture_fstop=c['fstop']
W=bpy.data.worlds.new('w');S.world=W;W.use_nodes=True;bg=next(x for x in W.node_tree.nodes if x.type=='BACKGROUND');bg.inputs[0].default_value=(.35,.5,1,1);bg.inputs[1].default_value=0
R=S.render;R.engine='CYCLES';R.resolution_x=int(1080*scale);R.resolution_y=int(1920*scale);R.resolution_percentage=100;R.use_persistent_data=True;R.film_transparent=False;R.threads_mode='FIXED';R.threads=4
Y=S.cycles;Y.device='CPU';Y.samples=spp;Y.use_adaptive_sampling=True;Y.adaptive_threshold=.02;Y.use_denoising=True;Y.denoiser='OPENIMAGEDENOISE';Y.max_bounces=3;Y.diffuse_bounces=3;Y.glossy_bounces=1;Y.caustics_reflective=False;Y.pixel_filter_type='BLACKMAN_HARRIS';Y.sample_clamp_indirect=6
S.view_settings.view_transform='Standard';VL=S.view_layers[0];VL.use_pass_position=True
R.image_settings.media_type='MULTI_LAYER_IMAGE' if hasattr(R.image_settings,'media_type') else None
R.image_settings.file_format='OPEN_EXR_MULTILAYER';R.image_settings.color_depth='32'
import OpenEXR
def shoot(name,pos=False):
    fn=os.path.abspath(f'{out}/{name}.exr');R.filepath=fn;t=time.time();bpy.ops.render.render(write_still=True)
    ch=OpenEXR.File(fn,separate_channels=True).channels()
    pick=lambda key:np.stack([next(v.pixels for n,v in ch.items() if n.endswith(key+'.'+x)) for x in key_ax[key]],-1)
    key_ax={'Combined':'RGB','Position':'XYZ'};np.save(f'{out}/{name}.npy',pick('Combined').astype(np.float32 if pos else np.float16))
    os.remove(fn);print('SHOT',name,'%.1fs'%(time.time()-t),pick('Combined').mean(),flush=True)
jobs=[('pos',None),('amb',None)]+[(f'e{k}',k) for k in range(NG)]+[(f'l{i:02d}',p) for i,p in enumerate(cfg['lights'])]
ld=bpy.data.lights.new('l','POINT');ld.shadow_soft_size=cfg['light_r'];ld.energy=cfg['light_w'];lo=bpy.data.objects.new('l',ld);S.collection.objects.link(lo);lo.visible_camera=False
for j,(n,p) in enumerate(jobs):
    if j<rngs[0] or j>=rngs[1] or os.path.exists(f'{out}/{n}.npy'):continue
    bg.inputs[1].default_value=1. if n=='amb' else 0;isE=n[0]=='e';lo.hide_render=not n[0]=='l';mats['wood'].inputs['Emission Strength'].default_value=1. if isE else 0
    R.use_persistent_data=n[0]=='l'
    if isE:
        for me,col,w in emo:me.attributes['Em'].data.foreach_set('color',np.concatenate([col*w[:,p:p+1],np.ones((len(col),1),np.float32)],1).astype(np.float32).ravel());me.update_tag()
    if n[0]=='l':lo.location=p
    if n=='pos':
        m=bpy.data.materials.new('P');m.use_nodes=True;t=m.node_tree;t.nodes.clear();a=t.nodes.new('ShaderNodeNewGeometry');e=t.nodes.new('ShaderNodeEmission');q=t.nodes.new('ShaderNodeOutputMaterial');ad=t.nodes.new('ShaderNodeVectorMath');ad.inputs[1].default_value=(20,20,20);t.links.new(a.outputs['Position'],ad.inputs[0]);t.links.new(ad.outputs[0],e.inputs[0]);t.links.new(e.outputs[0],q.inputs[0])
        VL.material_override=m;Y.samples=1;Y.use_denoising=False;Y.use_adaptive_sampling=False;fw=Y.filter_width;Y.filter_width=.01;lo.hide_render=True;df=cd.dof.use_dof;cd.dof.use_dof=False;R.resolution_percentage=200;shoot(n,True);R.resolution_percentage=100;cd.dof.use_dof=df;VL.material_override=None;Y.samples=spp;Y.use_denoising=True;Y.use_adaptive_sampling=True;Y.filter_width=fw;continue
    shoot(n)
