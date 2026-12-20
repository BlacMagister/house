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
# Upholstery: pillow-shaped superellipsoids and continuous sewn welts.
from mathutils import Vector
b.ops.wm.read_factory_settings(use_empty=True)
def signed(n,e):
 return m.copysign(abs(n)**e,n)
def textile(name,center,size,color,angle=0,ex=.36):
 verts=[];faces=[];uv=[]
 def point(u,v):
  x=signed(m.cos(u),ex)*signed(m.cos(v),ex)
  y=signed(m.sin(u),ex)*signed(m.cos(v),ex)
  z=signed(m.sin(v),ex)
  crease=.018*m.sin(27*x+4*z)*y**8+.013*m.sin(22*y+z)*x**6
  inset=.042*m.exp(-((abs(z)-.63)/.068)**2)
  a=x*size[0]*(1-inset*.23)*.5
  b1=y*size[1]*(1-inset*.23)*.5
  c=z*size[2]*.5*(1+crease)
  return Vector((a,b1*m.cos(angle)-c*m.sin(angle),b1*m.sin(angle)+c*m.cos(angle)))+Vector(center)
 for j in range(21):
  for k in range(41):
   u=k*m.pi/20;v=(j-10)*m.pi/20
   pt=point(u,v);verts.append(pt);uv.append((k/12,j/10))
   i=len(verts)-1
   if j and k:faces.append((i-42,i-41,i,i-1))
 mesh(name,verts,faces,color)
 obj=b.context.scene.objects.get(name)
 for poly in obj.data.polygons:poly.use_smooth=True
 layer=obj.data.uv_layers.new(name="UVMap")
 for l in obj.data.loops:layer.data[l.index].uv=uv[l.vertex_index]
 verts=[];faces=[]
 for v in [.31,-.31]:
  for i in range(80):
   u=i*m.pi/40;pt=point(u,v)
   normal=(point(u+.006,v)-point(u-.006,v)).cross(point(u,v+.006)-point(u,v-.006)).normalized()
   side=(point(u,v+.006)-point(u,v-.006)).normalized()
   for j in range(5):
    t=2*m.pi*j/5;verts.append(pt+normal*(.002+.005*m.cos(t))+side*(.005*m.sin(t)))
    a=len(verts)-1;d=a+1 if j<4 else a-4
    if i:faces.append((a-5,d-5,d,a))
 mesh(name+' welt',verts,faces,[c*.63 for c in color])
def chassis(center,dimensions,radius,color):
 b.ops.mesh.primitive_cube_add(size=1,location=center);o=b.context.object;o.dimensions=dimensions;b.ops.object.transform_apply(location=False,rotation=False,scale=True)
 a=o.modifiers.new('edge','BEVEL');a.width=radius;a.segments=3;o.modifiers.new('normals','WEIGHTED_NORMAL')
 mat=b.data.materials.new('frame');mat.diffuse_color=(*color,1);o.data.materials.append(mat)
chassis((0,0,.142),(1.86,.73,.196),.033,(.042,.023,.016))
chassis((0,0,.236),(2.01,.833,.045),.017,(.214,.135,.075))
chassis((0,0,.301),(2.035,.875,.115),.047,(.38,.296,.22))
chassis((0,.357,.575),(1.97,.171,.62),.079,(.54,.428,.314))
for i in [-1,1]:
 textile('seat'+str(i),(i*.426,-.061,.455),(.861,.808,.246),(.697,.581,.435),0,.295)
 textile('back'+str(i),(i*.432,.199,.765),(.867,.301,.554),(.681,.558,.408),-.19,.398)
 textile('arm'+str(i),(i*.941,-.013,.52),(.19,.884,.506),(.533,.424,.323),0,.31)
b.ops.export_scene.gltf(filepath=os.path.abspath('public/sofa.glb'),export_apply=True)
