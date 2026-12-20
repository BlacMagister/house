import * as T from "three";

// Static lighting volume in world space. Each cell represents 10 cm.
// Red records nearby solid geometry, green the warm spill of the fixtures.
export function lightingVolume() {
  const W = 144,
    H = 80,
    D = 244,
    N = W * H * D;
  const solid = new Uint8Array(N),
    light = new Uint8Array(N);
  const bounds = (v: number, d: number, n: number) => [
    Math.max(0, Math.floor(10 * v + 2 - 5 * d)),
    Math.min(n - 1, Math.floor(10 * v + 2 + 5 * d)),
  ];
  function occupy(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    const [x0, x1] = bounds(x, w, W),
      [y0, y1] = bounds(y, h, H),
      [z0, z1] = bounds(z, d, D);
    if (x0 > x1) return;
    for (let k = z0; k <= z1; k++)
      for (let j = y0; j <= y1; j++) {
        const start = (k * H + j) * W;
        solid.fill(255, start + x0, start + x1 + 1);
      }
  }
  function spot(
    x: number,
    y: number,
    z: number,
    rx: number,
    ry: number,
    rz: number,
    strength = 1,
  ) {
    const [x0, x1] = bounds(x, rx * 2, W),
      [y0, y1] = bounds(y, ry * 2, H),
      [z0, z1] = bounds(z, rz * 2, D);
    for (let k = z0; k <= z1; k++)
      for (let j = y0; j <= y1; j++)
        for (let i = x0; i <= x1; i++) {
          const r =
            ((i * 0.1 - 0.15 - x) / rx) ** 2 +
            ((j * 0.1 - 0.15 - y) / ry) ** 2 +
            ((k * 0.1 - 0.15 - z) / rz) ** 2;
          const index = i + W * (j + k * H);
          if (r < 1)
            light[index] = Math.min(
              255,
              light[index] + 255 * strength * (1 - r) ** 3,
            );
        }
  }
  // Separable box filters, with replicated boundary cells.
  function blur(
    src: Uint8Array,
    dst: Uint8Array,
    n: number,
    stride: number,
    r: number,
  ) {
    for (let base = 0; base < N; base += n * stride)
      for (let a = base; a < base + stride; a++) {
        let sum = src[a] * (r + 1);
        for (let i = 1; i <= r; i++) sum += src[a + i * stride];
        for (let i = 0; i < n; i++) {
          dst[a + i * stride] = sum / (2 * r + 1);
          sum +=
            src[a + Math.min(n - 1, i + r + 1) * stride] -
            src[a + Math.max(0, i - r) * stride];
        }
      }
  }
  function bake(groups: T.Group[]) {
    const tmp = new Uint8Array(N),
      bytes = new Uint8Array(N * 2);
    blur(solid, tmp, W, 1, 1);
    blur(tmp, solid, H, W, 1);
    blur(solid, tmp, D, W * H, 1);
    blur(tmp, solid, W, 1, 4);
    blur(solid, tmp, H, W, 4);
    blur(tmp, solid, D, W * H, 4);
    for (let i = 0; i < N; i++) {
      bytes[i * 2] = solid[i];
      bytes[i * 2 + 1] = light[i];
    }
    const texture = new T.Data3DTexture(bytes, W, H, D);
    texture.format = T.RGFormat;
    texture.minFilter = texture.magFilter = T.LinearFilter;
    texture.needsUpdate = true;
    const brightness = { value: 1 };
    const transfer = new T.TextureLoader().load("/irradiance.jpg");
    transfer.flipY = false;
    transfer.minFilter = transfer.magFilter = T.LinearFilter;
    transfer.generateMipmaps = false;
    const used = new Set<T.Material>();
    for (const g of groups)
      g.traverse((obj) => {
        if (!(obj instanceof T.Mesh)) return;
        const m = obj.material;
        if (!obj.geometry.hasAttribute("bakedUV"))
          obj.geometry.setAttribute(
            "bakedUV",
            new T.BufferAttribute(
              new Float32Array(obj.geometry.attributes.position.count * 2),
              2,
            ),
          );
        if (
          !(m instanceof T.MeshStandardMaterial) ||
          used.has(m) ||
          m.transparent ||
          m.emissive.getHex()
        )
          return;
        used.add(m);
        m.onBeforeCompile = (shader) => {
          shader.uniforms.transferMap = { value: transfer };
          shader.uniforms.field = { value: texture };
          shader.uniforms.brightness = brightness;
          shader.vertexShader =
            "attribute vec2 bakedUV; varying vec2 chartUV; varying vec3 housePos;\n" +
            shader.vertexShader.replace(
              "#include <project_vertex>",
              "#include <project_vertex>\nchartUV=bakedUV; housePos=(modelMatrix*vec4(transformed,1.)).xyz;",
            );
          shader.fragmentShader =
            "varying vec3 housePos; varying vec2 chartUV; uniform sampler2D transferMap; uniform highp sampler3D field; uniform float brightness;\n" +
            shader.fragmentShader.replace(
              "#include <opaque_fragment>",
              `
      vec3 Nw=inverseTransformDirection(normal,viewMatrix);
      vec3 uvw=(housePos+vec3(.2)+Nw*.24)/vec3(14.4,8.,24.4);
      if(all(greaterThan(uvw,vec3(0.)))&&all(lessThan(uvw,vec3(1.)))){
       vec2 baked=texture(field,uvw).rg;
       float occ=clamp((baked.r-.12)*1.53,0.,.81);
       vec3 transfer=texture2D(transferMap,chartUV).rgb;
       float mapped=step(.0001,chartUV.x);
       float visibility=mix(1.-occ, .23+.77*transfer.r,mapped*.83);
       float bounce=mix(1.,.53+.71*transfer.g,mapped);
       vec3 warm=vec3(1.,.618,.258)*brightness;
       float lamp=transfer.b*transfer.b*mapped;
       outgoingLight=visibility*(outgoingLight*bounce+diffuseColor.rgb*warm*(baked.g*.93+lamp*.84));
       // Shape the up/down beams on the two stone entrance piers.
       if (housePos.z>23.63 && housePos.z<23.74 && Nw.z>.8) {
         float dx=min(abs(housePos.x-.55),abs(housePos.x-8.9));
         float h=max(0.,abs(housePos.y-1.98)-.15);
         float cone=1.-smoothstep(.04+.18*h,.085+.41*h,dx);
         outgoingLight+=warm*diffuseColor.rgb*cone*3.2*exp(-2.25*h);
       }
       // Honed marble joints, filtered to subpixel width in distant views.
       float elevation=min(abs(housePos.y),abs(housePos.y-3.55));
       if(elevation<.001 && Nw.y>.96 && housePos.z<19.){
         vec2 tileUV=housePos.xz/1.2;
         vec2 fw=max(fwidth(tileUV),vec2(.0001));
         vec2 dist=abs(fract(tileUV+.5)-.5);
         vec2 joint=clamp((.0015+.5*fw-dist)/fw,0.,1.)*min(vec2(1.),.003/fw);
         outgoingLight*=1.-.31*max(joint.x,joint.y);
       }
       // Grazing uplight along the bronze fins.
       if(housePos.z>21.33 && housePos.z<21.55 && housePos.x>6.46 && housePos.x<8.99 && housePos.y>3.55){
         float h=housePos.y-3.55;
         vec2 beam=vec2(housePos.x-6.57,housePos.x-8.76)/(.17+.36*h);
         outgoingLight+=warm*diffuseColor.rgb*dot(exp(-beam*beam),vec2(3.7))*exp(-.85*h);
       }
      }
      #include <opaque_fragment>
    `,
            );
        };
      });
    return brightness;
  }
  return { occupy, spot, bake };
}
