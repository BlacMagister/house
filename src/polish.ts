import * as T from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

// One clipped reflection pass for the occupied storey. Leave the stairwell open.
export function polish() {
  const planes = (rects: number[][]) =>
    mergeGeometries(
      rects.map(([x, z, w, d]) =>
        new T.PlaneGeometry(w, d).translate(x, -z, 0),
      ),
    );
  const floors = [
    planes([
      [4.9, 12.6, 9.2, 12.8],
      [11.65, 16.61, 4.3, 4.78],
      [2.05, 3.1, 3.5, 6.2],
      [4.65, 21.5, 7.5, 5],
    ]),
    planes([
      [7, 5.57, 13.5, 8.14],
      [7.715, 11.82, 12.07, 4.36],
      [7, 16.54, 13.5, 5.08],
    ]),
  ];
  const mirror = new Reflector(floors[0], {
    textureWidth: 512,
    textureHeight: 384,
    multisample: 0,
    shader: {
      name: "Polished stone",
      uniforms: {
        tDiffuse: { value: null },
        textureMatrix: { value: null },
        color: { value: null },
      },
      vertexShader: `uniform mat4 textureMatrix;
 varying vec4 projected; varying vec3 world;
 void main(){
 projected=textureMatrix*vec4(position,1.);
 world=(modelMatrix*vec4(position,1.)).xyz;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,
      fragmentShader: `uniform sampler2D tDiffuse;
 varying vec4 projected; varying vec3 world;
 void main(){
 vec3 eye=normalize(cameraPosition-world);
 float driveway=step(19.,world.z);
 float grazing=pow(1.-abs(eye.y),3.);
 vec3 reflection=textureLod(tDiffuse,projected.xy/projected.w,1.65+driveway*.95).rgb;
 gl_FragColor=vec4(reflection,(.085+.24*grazing)*(1.-.35*driveway));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
    },
  });
  mirror.rotation.x = -Math.PI / 2;
  const target = mirror.getRenderTarget();
  target.texture.generateMipmaps = true;
  target.texture.minFilter = T.LinearMipmapLinearFilter;
  const mat = mirror.material as T.ShaderMaterial;
  mat.transparent = true;
  mat.depthWrite = false;
  mirror.renderOrder = -2;
  return { mirror, floors };
}
