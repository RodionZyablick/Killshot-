import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const { sin, cos, PI } = Math,
  TAU = 2 * PI,
  V = (...p) => new T.Vector3(...p);
let lite = false;
function heartGeometry() {
  // Loft a smooth, rounded jewel through an asymmetric pair of lobes.
  const outline = [
    [
      [0, 0.495],
      [0.315, 1.114],
      [1.036, 0.956],
      [1.018, 0.302],
    ],
    [
      [1.018, 0.302],
      [1.009, -0.155],
      [0.615, -0.406],
      [0.328, -0.67],
    ],
    [
      [0.328, -0.67],
      [0.195, -0.792],
      [0.074, -0.91],
      [0, -1.054],
    ],
  ].map((c) => new T.CubicBezierCurve3(...c.map((i) => V(...i))));
  const profile = new T.CurvePath();
  profile.curves = outline;
  const A = lite ? 140 : 240,
    B = lite ? 56 : 104,
    p = [],
    idx = [];
  for (let j = 0; j <= B; j++)
    for (let i = 0; i < A; i++) {
      const u = i / A,
        a = u * TAU,
        b = (j / B - 0.5) * PI,
        r = cos(b),
        s = sin(b);
      const m = profile.getPoint(u <= 0.5 ? u * 2 : 2 - u * 2);
      let x = m.x * (u < 0.5 ? 1 : -1) * r,
        y = m.y * r + 0.055 * s * s;
      const bend = Math.pow(1 - r * r, 0.86);
      x += (sin(a) * r - x) * bend * 0.7;
      y += (cos(a) * r * 0.9 - y + 0.055 * s * s) * bend * 0.86;
      if (y < 0) y += (Math.sqrt(x * x + 0.015 * s * s) - Math.abs(x)) * -y * 1.44;
      let z = 0.577 * s * (1 - 0.091 * y * y + 0.113 * x * x + 0.15 * y);
      const ridges =
        0.009 * sin(13 * x + 2 * y + sin(6 * y)) +
        0.006 * cos(15 * y + sin(x * 9)) +
        0.002 * sin(32 * x - 15 * y);
      x *= 1 + 0.006 * cos(10 * y + 6 * z) + 0.003 * sin(18 * y) + 0.5 * ridges;
      y += 0.026 * x + 0.03 * x * x * x + 0.009 * cos(12 * x + 6 * z);
      z *= 1 + ridges + 0.007 * sin(23 * x + 8 * y) + 0.007 * cos(16 * y);
      p.push(x, y, z);
      if (j < B) {
        let k = j * A + i,
          l = j * A + ((i + 1) % A);
        idx.push(k, k + A, l, l, k + A, l + A);
      }
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
// Two intertwined wires wound on a tilted armature, with paired coils and tapered ends.
function wreath(path, steps, twists, nBarbs, thick, thorn, phase) {
  const parts = [];
  const up = V(0, 1, 0),
    axis = (t) =>
      path(t + 0.0001)
        .sub(path(t - 0.0001))
        .normalize();
  function loc(t, a, r, h = 0) {
    let u = axis(t),
      v = u.clone().cross(up).normalize(),
      w = v.clone().cross(u);
    return path(t)
      .addScaledVector(v, cos(a) * r)
      .addScaledVector(w, sin(a) * r)
      .addScaledVector(u, h);
  }
  function tube(fn, count, rad, sides = 8) {
    class Line extends T.Curve {
      getPoint(t) {
        return fn(t);
      }
    }
    const geo = new T.TubeGeometry(
      new Line(),
      lite ? Math.floor(count * 0.68) : count,
      rad,
      lite ? 5 : sides,
      false,
    );
    if (typeof rad === 'function') throw new Error();
    parts.push(geo);
  }
  for (let s = 0; s < 2; s++) tube((t) => loc(t, TAU * twists * t + PI * s, thick * 0.92), steps, thick, 8);
  for (let j = 0; j < nBarbs; j++) {
    const t = (j + phase) / nBarbs;
    const a = 1.15 + j * 2.39,
      sc = thorn * (0.9 + 0.22 * sin(37 * j));
    for (let k = 0; k < 2; k++) {
      const q = a + k * 1.89,
        sgn = k ? 1 : -1;
      tube(
        (h) => loc(t, 3.15 * PI * h + q, thick * 2.62, thick * (h * 3.4 - 1.75 + sgn * 1.86)),
        21,
        thick * 0.91,
      );
      for (let dir of [-1, 1]) {
        const b = q + (dir > 0 ? 0 : PI);
        let v0 = loc(t, b, thick * 1.65, thick * (sgn * 1.85 + dir * 1.3));
        const v1 = loc(t, b + 0.09, sc * 0.52, dir * sc * 0.23 + sgn * thick * 1.2),
          v2 = loc(t, b + 0.25, sc, sc * dir * (0.86 + 0.3 * sin(31 * j * 2 + k)));
        const nSides = lite ? 5 : 8,
          nLong = lite ? 3 : 7;
        const g = new T.TubeGeometry(
          new T.QuadraticBezierCurve3(v0, v1, v2),
          nLong,
          thick * 1.42,
          nSides,
          false,
        );
        const { position, normal } = g.attributes;
        for (let i = 0; i < position.count; i++) {
          const v = V().fromBufferAttribute(position, i),
            n = V().fromBufferAttribute(normal, i);
          v.addScaledVector(n, -thick * 1.42 * Math.pow(Math.floor(i / (nSides + 1)) / nLong, 0.81));
          position.setXYZ(i, v.x, v.y, v.z);
        }
        g.computeVertexNormals();
        parts.push(g);
      }
    }
  }
  return mergeGeometries(parts);
}
const vertex = `
varying vec3 N,V,P;
void main(){
 vec4 vp=modelViewMatrix*vec4(position,1.);
 P=position;V=-vp.xyz;N=normalMatrix*normal;
 gl_Position=projectionMatrix*vp;
}`;
const common = `
varying vec3 N,V,P;
uniform sampler2D map;
uniform float time,light,energy;
float sat(float x){return clamp(x,0.,1.);}
float peak(float x){return exp(-x*x);}
float windowlight(vec3 r,vec3 d,vec3 u,float l,float w){
  d=normalize(d);vec3 ax=normalize(cross(d,u));
  vec2 q=vec2(dot(r,ax)/l,dot(r,cross(ax,d))/w);
  float f=abs(q.y)+q.x*q.x*.28;
  return (1.-smoothstep(.66,1.17,f))*smoothstep(.26,.52,dot(d,r));
}
float studio(vec3 r){
  float k=windowlight(r,vec3(-.55,.87,.56),vec3(1.,1.,0.),.31,.081);
  k+=.75*windowlight(r,vec3(-.64,.68,.64),vec3(1.,1.,0.),.22,.017);
  k+=.66*windowlight(r,vec3(.69,.54,.35),vec3(-.5,1.,0.),.15,.057);
  k+=.9*windowlight(r,vec3(.37,.51,-.73),vec3(0.,1.,0.),.24,.1);
  k+=.68*windowlight(r,vec3(-.99,-.05,-.42),vec3(.34,.2,1.),.03,.35);
  k+=.84*windowlight(r,vec3(.97,-.25,-.08),vec3(.2,.6,1.),.022,.19);
  k+=.46*windowlight(r,vec3(.32,-.86,.3),vec3(.86,.5,.9),.12,.025);
  k+=.28*windowlight(r,vec3(-.3,-.8,-.35),vec3(.7,0.,.9),.32,.035);
  k+=.42*pow(max(0.,dot(r,normalize(vec3(-.48,.85,.54)))),16.);
  return k;
}`;
const ruby =
  common +
  `
void main(){
 vec3 v=normalize(V),n=normalize(N);
 vec2 uv=P.xy+P.z*vec2(.2,.07);
 vec3 flaws=texture2D(map,uv*.73).rgb-.5;
 vec3 veins=texture2D(map,uv*.47+n.xy*.116+flaws.xy*.08+vec2(time*.013,-time*.008)).rgb;
 vec3 cell=texture2D(map,P.yx*.8+veins.rg*.07+n.xy*.18).rgb;
 n=normalize(n+flaws*.086+sin(P*39.+veins*.8)*.009);
 vec3 r=reflect(-v,n);
 float f=abs(dot(n,v)),edge=pow(1.-f,2.);
 float a=sat(.63+dot(n,normalize(vec3(-.5,.93,.85)))*.4);
 float s=studio(r);
 float caustic=peak((f-.49+flaws.g*.55)*8.);
 float hot=peak((f-.7+flaws.b*.14+.06*sin(14.*P.y+9.*P.x))*10.);
 float streak=peak((veins.b+cell.g+flaws.r*.7-1.12)*14.);
 float veins2=pow(sat(veins.r*.9+cell.b*.65-.35),3.);
 float glow=veins2*.84+cell.r*.18+veins.g*.43;
 float b=sat(.38+(.47*r.y+.25*r.x)+.28*r.z+glow*.48);
 float red=.073+.56*pow(b,2.)+glow*(.2+.7*energy)+.25*streak*glow;
 red+=caustic*(.4+glow*1.6)+hot*(.07+.51*veins.b);
 red+=.37*peak((r.y+.63-.26*r.x)*7.)+.36*peak((r.x+.67+.27*r.z)*11.);
 red*=.32+.68*smoothstep(.05,.41,f);
 red+=edge*.23+peak((f-.17)*28.)*.65;
 red=red*red*.79+.045+light*.12+energy*.13;
 float yy=P.y;
 float w1=abs(yy-.365*P.x+.119-.061*sin(3.*P.x+time*.8));
 float w2=abs(yy+.395*P.x+.29-.058*cos(2.9*P.x+time*.75));
 red*=1.-.42*peak(min(w1,w2)*14.);
 red=min(red,1.9);
 vec3 col=vec3(red,.009*red,.043*red);
 col+=max(0.,red-1.03)*vec3(.18,.12,.099);
 col+=vec3(1.,.87,.9)*s*(.68+edge*.6+glow*.23);
 col+=vec3(.9,.14,.11)*pow(1.-f,5.)+.5*vec3(1.,.9,.86)*peak((f-.099)*78.);
 col+=vec3(.62,.38,.31)*smoothstep(.78,.85,cell.b)*smoothstep(.69,.8,veins.b);
 gl_FragColor=vec4(col,1.);
}`;
const silver =
  common +
  `
void main(){
 vec3 v=normalize(V),n=normalize(N),r=reflect(-v,n);
 float f=abs(dot(n,v)),rim=pow(1.-f,2.);
 float j=r.y*.69+r.x*.27+.05*sin(r.z*11.);
 float lum=.056+.14*r.y*r.y+.6*smoothstep(.12,.48,j)-.69*smoothstep(.49,.54,j)+.9*peak((j-.61)*33.)+.8*peak((j+.38)*21.)+.38*peak((r.x+.81)*28.);
 lum+=.68*studio(r)+.54*rim;
 vec3 col=vec3(.99,.983,1.)*lum;
 float refl=1.-smoothstep(-.9,-.2,r.z);
 col=mix(col,vec3(.59,.012,.027)*(.22+lum),refl*.82)+vec3(.75,.007,.022)*peak((j+.57)*12.);
 col*=.55+.45*smoothstep(-1.3,.8,P.z);
 col+=vec3(.25,.018,.01)*light;
 gl_FragColor=vec4(col,1.);
}`;
const sky = `
uniform float time,light,energy,aspect,scale;
uniform vec2 drift;
uniform sampler2D map;
varying vec2 tc;
void main(){
 vec2 p=(tc-.5)*vec2(aspect,1.)/scale;
 vec2 uv=p*vec2(.26,.42)+vec2(.666,.42)+drift*.023;
 float t=time*.008;
 vec3 mist=texture2D(map,uv+vec2(t*.5,-.6*t)).rgb;
 vec3 smoke=texture2D(map,uv*1.25+mist.gr*.09+vec2(-t,-t*.2)).rgb;
 vec3 dust=texture2D(map,uv*3.1-smoke.bg*.08+vec2(0.,t)).rgb;
 float air=mist.r*.4+smoke.b*.4+dust.g*.2;
 float dist=length(p*vec2(1.,1.34)+drift*.037);
 float glow=exp(-dist*dist*6.4);
 float fog=exp(-dist*dist*2.6);
 float burn=glow*(.63+1.24*energy+.41*light);
 float value=(.044+fog*.2+glow*.56)*(max(air-.24,0.)*1.7+smoke.r*.16)+burn*.28;
 vec3 col=vec3(.016,.012,.019)+vec3(.93,.03,.063)*value+vec3(.035,.028,.035)*air;
 col+=vec3(.4,.16,.18)*pow(max(0.,air-.37),2.)*(fog+energy*.9);
 col*=1.-.63*smoothstep(.23,.86,dist);
 gl_FragColor=vec4(col,1.);
}`;

export async function world(canvas, noise, record) {
  const ctx = canvas.getContext('webgl2', {
    alpha: false,
    antialias: true,
    preserveDrawingBuffer: record,
    powerPreference: 'high-performance',
  });
  if (!ctx) return null;
  const debug = ctx.getExtension('WEBGL_debug_renderer_info');
  lite =
    !record &&
    !!debug &&
    /swiftshader|llvmpipe|software renderer/i.test(ctx.getParameter(debug.UNMASKED_RENDERER_WEBGL));
  const renderer = new T.WebGLRenderer({
    canvas,
    context: ctx,
    alpha: false,
    antialias: true,
    preserveDrawingBuffer: record,
  });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(33, 1, 0.1, 30);
  const map = await new T.TextureLoader().loadAsync(noise);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  const uniforms = {
    map: { value: map },
    time: { value: 0 },
    light: { value: 0 },
    energy: { value: 0 },
    aspect: { value: 1 },
    scale: { value: 1 },
    drift: { value: new T.Vector2() },
  };
  const make = (f) => new T.ShaderMaterial({ uniforms, vertexShader: vertex, fragmentShader: f });
  const chrome = make(silver),
    gem = make(ruby);
  const bg = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: 'varying vec2 tc; void main(){tc=uv; gl_Position=vec4(position.xy,1.,1.);}',
      fragmentShader: sky,
      depthTest: false,
      depthWrite: false,
    }),
  );
  bg.frustumCulled = false;
  bg.renderOrder = -50;
  scene.add(bg);
  const root = new T.Group(),
    heart = new T.Mesh(heartGeometry(), gem);
  scene.add(root);
  root.add(heart);
  const ring = (rx, rz, angle, y, depth, shift, bs, thick, spike, phase) => {
    const geo = wreath(
      (t) => {
        let q = t * TAU,
          x = rx * cos(q),
          z = rz * sin(q);
        return V(x, y + angle * x + depth * z + 0.047 * sin(3 * q + shift), z);
      },
      540,
      39,
      bs,
      thick,
      spike,
      phase,
    );
    let mesh = new T.Mesh(geo, chrome);
    root.add(mesh);
    return mesh;
  };
  const one = ring(1.255, 0.743, 0.365, -0.03, -0.08, 1, 13, 0.015, 0.17, 0.19);
  const two = ring(1.138, 0.73, -0.395, -0.11, -0.215, 11, 12, 0.013, 0.14, 0.69);
  const farMaterial = make(silver.replace('vec4(col,', 'vec4(col*vec3(.42,.32,.33),'));
  const cable = (angle, h, bow, z, phase) => {
    let g = wreath(
      (t) => {
        let x = 12 * (t - 0.5);
        return V(
          x,
          angle * x + h + bow * x * x + 0.078 * sin(x * 2 + phase),
          z + 0.37 * sin(x * 1.7 + phase),
        );
      },
      625,
      46,
      17,
      0.016,
      0.172,
      phase,
    );
    let m = new T.Mesh(g, farMaterial);
    scene.add(m);
    return m;
  };
  const left = cable(0.502, 0.021, 0.022, -1.42, 0.5),
    right = cable(-0.227, -0.0002, -0.025, -2.25, 0.0);
  let baseW, baseH;
  const tmp = V();
  function render(e) {
    const { w, h, t, cx, cy, unit, energy, boost, pulse, x, y, yaw, roll, zoom, moveY, moveX } = e;
    baseW = w;
    baseH = h;
    let rw = Math.round(w * (e.quality || 1)),
      rh = Math.round(h * (e.quality || 1));
    if (canvas.width !== rw || canvas.height !== rh) renderer.setSize(rw, rh, false);
    camera.aspect = w / h;
    camera.position.z = (h * 0.5) / unit / Math.tan((33 * Math.PI) / 360);
    camera.setViewOffset(w, h, w * 0.5 - cx, h * 0.5 - cy, w, h);
    camera.updateProjectionMatrix();
    uniforms.time.value = t;
    uniforms.light.value = pulse;
    uniforms.energy.value = energy + boost * 0.43;
    uniforms.aspect.value = w / h;
    uniforms.scale.value = (unit / h) * 3.45;
    uniforms.drift.value.set(x, y);
    root.position.set(moveX + x * 0.071, moveY + y * 0.06, 0);
    root.rotation.set(-0.026 - 0.071 * sin(t * 0.91) - y * 0.47, yaw + x * 0.65, roll - x * 0.074, 'ZXY');
    root.scale.setScalar(zoom);
    heart.scale.set(1 + pulse * 0.045, 1 + pulse * 0.058, 1 + pulse * 0.114);
    one.rotation.set(
      0.085 * sin(t * 1.3) + boost * 0.54,
      0.12 * sin(t * 0.52),
      0.094 * sin(t * 0.92) + boost * 0.31,
    );
    two.rotation.set(
      0.09 * cos(t * 0.79) - boost * 0.56,
      -0.136 * cos(t * 0.43),
      0.105 * cos(t * 0.57) - boost * 0.43,
    );
    left.position.y = 0.085 * sin(t * 0.61) + 0.14 * y;
    right.position.y = 0.122 * cos(t * 0.52) - 0.12 * y;
    left.rotation.z = roll * 0.24;
    right.rotation.z = roll * 0.41;
    right.position.x = x * 0.21;
    left.position.x = -x * 0.16;
    renderer.render(scene, camera);
  }
  function project(x, y, z) {
    tmp.set(x, y, z).applyMatrix4(root.matrixWorld).project(camera);
    return [(tmp.x + 1) * baseW * 0.5, (1 - tmp.y) * baseH * 0.5];
  }
  return { render, project, lite };
}
