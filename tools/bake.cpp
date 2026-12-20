// Minimal Embree 4 C API declarations used by the villa lightmap generator.
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <vector>
#include <cstdint>
using namespace std;
struct V{
 float x,y,z;
 V operator+(V b)const{return {x+b.x,y+b.y,z+b.z};}
 V operator-(V b)const{return {x-b.x,y-b.y,z-b.z};}
 V operator*(float t)const{return {x*t,y*t,z*t};}
 float dot(V b)const{return x*b.x+y*b.y+z*b.z;}
 V cross(V b)const{return {y*b.z-z*b.y,z*b.x-x*b.z,x*b.y-y*b.x};}
 V unit()const{return *this*(1.f/sqrt(dot(*this)));}
};
struct alignas(16) Ray{V p;float near;V d;float time,far;unsigned mask,id,flags;};
extern "C" {
 void* rtcNewDevice(const char*);
 void* rtcNewScene(void*);
 void* rtcNewGeometry(void*,int);
 void* rtcSetNewGeometryBuffer(void*,int,unsigned,int,size_t,size_t);
 void rtcCommitGeometry(void*);
 unsigned rtcAttachGeometry(void*,void*);
 void rtcCommitScene(void*);
 void rtcOccluded1(void*,Ray*,void*);
}
void* scene;
bool clearRay(V p,V d,float dist){
 Ray r{p,.002f,d,0,dist,~0u,0,0};rtcOccluded1(scene,&r,nullptr);return r.far>0;
}
struct Chart{float x,y,w,h;V o,a,b;};
struct Light{V pos;float energy;};
const int W=2048;
unsigned char image[W*W*3];
int main(){
 unsigned count,n,m;
 if(fread(&count,4,1,stdin)!=1||fread(&n,4,1,stdin)!=1||fread(&m,4,1,stdin)!=1)return 1;
 vector<Chart> charts(n);vector<Light> lights(m);
 fread(charts.data(),sizeof(Chart),n,stdin);fread(lights.data(),sizeof(Light),m,stdin);
 auto dev=rtcNewDevice(nullptr);scene=rtcNewScene(dev);auto geom=rtcNewGeometry(dev,0);
 auto pos=rtcSetNewGeometryBuffer(geom,1,0,0x9003,12,count);
 auto idx=(unsigned*)rtcSetNewGeometryBuffer(geom,0,0,0x5003,12,count/3);
 if(!pos||!idx||fread(pos,12,count,stdin)!=count)return 2;
 for(unsigned i=0;i<count;i++)idx[i]=i;
 rtcCommitGeometry(geom);rtcAttachGeometry(scene,geom);rtcCommitScene(scene);
 const int samples=112;
 V rays[samples];
 for(int i=0;i<samples;i++){
  float t=(i+.5f)/samples,a=i*2.399963f;
  rays[i]={sqrt(t)*cos(a),sqrt(t)*sin(a),sqrt(1-t)};
 }
 #pragma omp parallel for schedule(dynamic,1)
 for(int j=0;j<int(n);j++){
  auto c=charts[j];V u=c.a.unit(),v=c.b.unit(),normal=u.cross(v);
  vector<Light> local;
  for(auto l:lights){
    V q=l.pos-c.o;
    if(q.dot(normal)<=0)continue;
    V r=q-c.a*clamp(q.dot(c.a)/c.a.dot(c.a),0.f,1.f)-c.b*clamp(q.dot(c.b)/c.b.dot(c.b),0.f,1.f);
    if(r.dot(r)<20)local.push_back(l);
  }
  for(int y=0;y<c.h;y++)for(int x=0;x<c.w;x++){
   V p=c.o+c.a*((x+.5f)/c.w)+c.b*((y+.5f)/c.h)+normal*.009f;
   float ao=0,sky=0,warm=0;
   float angle=fmodf(19.71f*x+81.3f*y,6.283185f),co=cos(angle),si=sin(angle);
   const V tangent=u*co+v*si,binormal=v*co-u*si;
   for(auto r:rays){
     V d=tangent*r.x+binormal*r.y+normal*r.z;
     if(clearRay(p,d,.52f)){
       ao+=1;
       if(clearRay(p+d*.516f,d,16.f))sky+=.7f+.3f*d.y;
     }else if(clearRay(p,d,.135f))ao+=.52f;
   }
   for(const auto &l:local){
    V d=l.pos-p;float dd=d.dot(d);if(dd>20)continue;
    float dist=sqrt(dd);d=d*(1/dist);
    float amount=l.energy*max(0.f,d.dot(normal))*(.28f+.72f*max(0.f,d.y))/(.23f+dd);
    if(amount>.005f&&clearRay(p,d,dist-.06f))warm+=amount;
   }
   unsigned char *pixel=image+3*((int(c.y)+y)*W+int(c.x)+x);
   pixel[0]=round(255*ao/samples);pixel[1]=round(255*sky/samples);pixel[2]=round(255*sqrt(min(1.f,warm*.46f)));
  }
  // Edge dilation avoids light leaking from neighbouring charts.
  for(int y=-2;y<c.h+2;y++)for(int x=-2;x<c.w+2;x++){
   int dest=3*((int(c.y)+y)*W+int(c.x)+x);
   int src=3*((int(c.y)+clamp(y,0,int(c.h)-1))*W+int(c.x)+clamp(x,0,int(c.w)-1));
   for(int k=0;k<3;k++)image[dest+k]=image[src+k];
  }
 }
 fwrite(image,1,sizeof(image),stdout);
}
