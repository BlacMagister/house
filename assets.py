import bpy as b, math as m, random as r,os
r.seed(6)
b.ops.wm.read_factory_settings(use_empty=True)
def mesh(name,v,f,c):
 d=b.data.meshes.new(name);d.from_pydata(v,[],f)
 a=b.data.materials.new(name);a.diffuse_color=(*c,1);a.use_nodes=True;a.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(*c,1)
 d.materials.append(a);o=b.data.objects.new(name,d);b.context.collection.objects.link(o)
def export(name):
 b.ops.export_scene.gltf(filepath=os.path.abspath('public/'+name+'.glb'))
 b.ops.object.select_all(action='SELECT');b.ops.object.delete()
v=[];f=[]
for i in range(81):
 for j in range(9):
  a=j*2*m.pi/9;s=(.107+.055*(1-i/80)**5+.009*(i%2))
  v.append((.3*m.sin(i*.023)+s*m.cos(a),s*m.sin(a),i*.061))
  k=i*9+j;t=i*9+(j+1)%9
  if i:f.append((k,t,t-9,k-9))
mesh('trunk',v,f,(.24,.145,.07))
for l in range(4):
 v=[];f=[]
 for n in range(6):
  a=n*m.pi/3+l*2.41;length=2.5-l*.29
  def leaf(t,w=0,h=0):
   x=t*length
   return (.3+x*m.cos(a)-w*m.sin(a),x*m.sin(a)+w*m.cos(a),4.8+(.99+l*.47)*t-2.35*t*t+l*.09+h)
  for j in range(20):
   t=j/20;k=len(v);v.extend([leaf(t,-.023),leaf(t,.023),leaf(t+.05,.022),leaf(t+.05,-.022)]);f.append((k,k+1,k+2,k+3))
   for sign in [-1,1]:
    w=sign*(.12+.38*m.sin(t*3.14))*r.uniform(.76,1.15);k=len(v)
    v.extend([leaf(t),leaf(t+.05),leaf(t+.12,w*.6,-.06),leaf(t+.17,w,-abs(w)*.64),leaf(t+.066,w*.6,-.04)])
    f.extend([(k,k+1,k+2,k+4),(k+4,k+2,k+3)])
 mesh('fronds',v,f,(.014+l*.014,.054+l*.035,.004+l*.003))
export('palm')
for x,y,z,w,d,h,radius,c in [(0,0,.29,1.97,.84,.22,.09,(.27,.125,.05)),(0,.34,.62,1.96,.24,.72,.11,(.65,.53,.39))]+[(x,-.07,.47,.86,.7,.2,.095,(.86,.75,.59)) for x in [-.44,.44]]+[(x,.16,.77,.84,.23,.51,.11,(.83,.71,.55)) for x in [-.44,.44]]+[(x,0,.56,.16,.85,.48,.078,(.72,.58,.43)) for x in [-.94,.94]]+[(x,y,.12,.06,.06,.24,.02,(.12,.07,.035)) for x in [-.84,.84] for y in [-.32,.32]]:
 b.ops.mesh.primitive_cube_add(size=1,location=(x,y,z));o=b.context.object;o.dimensions=(w,d,h);b.ops.object.transform_apply(location=False,rotation=False,scale=True)
 if z==.77:o.rotation_euler.x=-.18
 a=o.modifiers.new('seams','BEVEL');a.width=radius;a.segments=5;o.modifiers.new('normals','WEIGHTED_NORMAL')
 mat=b.data.materials.new('linen');mat.diffuse_color=(*c,1);o.data.materials.append(mat)
b.ops.export_scene.gltf(filepath=os.path.abspath('public/sofa.glb'),export_apply=True)
