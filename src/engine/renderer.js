// Low-res render target + one full-screen post pass (Bayer dither, reduced colour depth, grain, chroma bleed, vignette, CRT/VHS).
import * as THREE from 'three';

export const snapUniform = { value: new THREE.Vector2(640, 360) }; // shared by every material for vertex snapping

const POST_VERT = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const POST_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D tDiffuse;
uniform vec2 res, crop;
uniform float time, dither, levels, grain, chroma, vig, crt, vhs, tear, flash, pulse, desat, bright, gamma;
varying vec2 vUv;

float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float bayer4(vec2 p){
  p = mod(floor(p), 4.0);
  int i = int(p.y)*4 + int(p.x);
  float m[16] = float[16](0.,8.,2.,10., 12.,4.,14.,6., 3.,11.,1.,9., 15.,7.,13.,5.);
  return (m[i] + 0.5) / 16.0;
}
void main(){
  vec2 px = (vUv * crop + (1.0 - crop) * 0.5) * res; // crop: the low-res image is a whole number of screen pixels per texel, centred
  vec2 t = floor(px);
  vec2 uv = (t + 0.5) / res;
  // horizontal tearing / VHS wobble (row based)
  float row = floor(t.y / 3.0);
  float tr = (hash(vec2(row, floor(time*18.0))) - 0.5) * tear * 0.22 * step(0.55, hash(vec2(row*0.37, floor(time*9.0))));
  uv.x += tr + sin(t.y*0.35 + time*6.0) * vhs * 0.0025;
  float ca = chroma / res.x;
  vec3 c;
  c.r = texture2D(tDiffuse, uv + vec2(ca, 0.0)).r;
  c.g = texture2D(tDiffuse, uv).g;
  c.b = texture2D(tDiffuse, uv - vec2(ca, 0.0)).b;
  c *= bright;
  c = pow(max(c, 0.0), vec3(1.0/gamma));
  float l = dot(c, vec3(0.3, 0.59, 0.11));
  c = mix(c, vec3(l), desat);
  // vignette
  vec2 q = vUv - 0.5; float vv = smoothstep(0.35, 0.95, length(q*vec2(1.15, 1.0)));
  c *= 1.0 - vv * (vig + pulse*0.35);
  // CRT scanlines (monitors/tapes only: crt>0)
  c *= 1.0 - crt * 0.28 * (0.5 + 0.5*sin(t.y*3.14159));
  // dithering + colour depth
  float b = bayer4(t) - 0.5;
  c += b * dither / levels;
  float g = (hash(t + floor(time*24.0)*7.31) - 0.5) * grain;
  c += g;
  c = floor(c*levels + 0.5) / levels;
  c = mix(c, vec3(1.0), flash);
  gl_FragColor = vec4(c, 1.0);
}`;

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false });
    this.gl.shadowMap.enabled = true;
    // reading a shader's info log makes the driver finish compiling it at once (a stall on Windows/ANGLE): only with ?debug
    this.gl.debug.checkShaderErrors = /[?&]debug/.test(location.search);
    this.gl.shadowMap.type = THREE.PCFShadowMap;
    this.gl.setClearColor(0x000000, 1);
    this.height = 360;
    this.params = { dither: 1.0, levels: 24, grain: 0.055, chroma: 0.6, vig: 0.55, crt: 0, vhs: 0, tear: 0, flash: 0, pulse: 0, desat: 0.08, bright: 1.0, gamma: 2.0 };
    this.rt = null;
    this.extra = []; // functions called before main render (mirrors, TV feeds)
    this.postScene = new THREE.Scene();
    this.postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.postMat = new THREE.ShaderMaterial({
      vertexShader: POST_VERT, fragmentShader: POST_FRAG, depthTest: false, depthWrite: false,
      uniforms: {
        tDiffuse: { value: null }, res: { value: new THREE.Vector2(640, 360) }, crop: { value: new THREE.Vector2(1, 1) }, time: { value: 0 },
        dither: { value: 1 }, levels: { value: 24 }, grain: { value: 0.05 }, chroma: { value: 0.6 }, vig: { value: 0.5 },
        crt: { value: 0 }, vhs: { value: 0 }, tear: { value: 0 }, flash: { value: 0 }, pulse: { value: 0 }, desat: { value: 0 }, bright: { value: 1 }, gamma: { value: 2 },
      },
    });
    this.postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.postMat));
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  setResolution(h) { this.height = h; this.resize(); }

  resize() {
    // Draw in real device pixels (Windows display scaling 125/150% would otherwise stretch the canvas a second time, blurry),
    // and pick the low-res size so every texel is exactly k×k screen pixels: with a fractional scale some pixel columns are
    // 2 px wide and others 3, which turns the dither pattern into visible stripes.
    const dpr = window.devicePixelRatio || 1;
    const w = Math.max(1, Math.round(window.innerWidth * dpr)), h = Math.max(1, Math.round(window.innerHeight * dpr));
    this.gl.setPixelRatio(1);
    this.gl.setSize(w, h, false);
    const k = Math.max(1, Math.round(h / this.height)); this.scaleK = k;
    this.rh = Math.ceil(h / k);
    this.rw = Math.max(64, Math.ceil(w / k));
    const aspect = this.rw / this.rh; // the camera fills the whole low-res image; the screen shows it minus < k px of crop
    this.postMat.uniforms.crop.value.set(w / (this.rw * k), h / (this.rh * k));
    if (this.rt) this.rt.dispose();
    this.rt = new THREE.WebGLRenderTarget(this.rw, this.rh, {
      minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true, stencilBuffer: false,
    });
    this.postMat.uniforms.res.value.set(this.rw, this.rh);
    // vertex snapping is off: at the internal resolution it moved edges by under a pixel, but it tilted every surface a little
    // differently, so paint bands, floor patches and doors 1–2 cm in front of a wall flickered through it (z-fighting)
    if (this.snap) snapUniform.value.set(this.rw, this.rh); else snapUniform.value.set(0, 0);
    this.aspect = aspect;
    this.onResize && this.onResize(aspect);
  }

  render(scene, camera, time) {
    const p = this.params, u = this.postMat.uniforms;
    for (const f of this.extra) f();
    this.gl.setRenderTarget(this.rt);
    this.gl.clear();
    this.gl.render(scene, camera);
    // keep the main scene's draw stats (the info is otherwise overwritten by the one-quad post pass) for the debug overlay
    this.stats = { calls: this.gl.info.render.calls, tris: this.gl.info.render.triangles, tex: this.gl.info.memory.textures, geo: this.gl.info.memory.geometries };
    this.gl.setRenderTarget(null);
    u.tDiffuse.value = this.rt.texture;
    u.time.value = time;
    for (const k in p) if (u[k]) u[k].value = p[k];
    this.gl.render(this.postScene, this.postCam);
  }
}
