import * as T from "three";
// Depth-tested lens scatter. One point draw for the whole villa.
export function halos(fixtures: number[]) {
  const positions = [],
    intensity = [];
  for (let i = 0; i < fixtures.length; i += 4) {
    positions.push(fixtures[i], fixtures[i + 1] + 0.046, fixtures[i + 2]);
    intensity.push(Math.min(1.2, fixtures[i + 3]));
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("power", new T.Float32BufferAttribute(intensity, 1));
  const material = new T.ShaderMaterial({
    uniforms: { scale: { value: 750 } },
    vertexShader: `uniform float scale; attribute float power; varying float strength;
    void main(){
      vec4 p=modelViewMatrix*vec4(position,1.);
      strength=power*smoothstep(.35,1.5,-p.z);
      gl_PointSize=clamp(scale/(-p.z),1.,136.);
      gl_Position=projectionMatrix*p;
    }`,
    fragmentShader: `varying float strength;
    void main(){
     float r=length(gl_PointCoord-.5)*2.;
     float a=exp(-r*r*8.)*.22+exp(-r*13.)*.96;
     gl_FragColor=vec4(1.,.62,.24,strength*a);
    }`,
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
  const points = new T.Points(geometry, material);
  points.renderOrder = 10;
  return points;
}
