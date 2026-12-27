// WebGL renderer for Mutabilis orbs.
// One canvas draws every orb in a single pass (browsers cap WebGL contexts at ~16, so never one canvas per orb).
// Nothing moves over the orb: the colour inside it is a noise field that is recomputed every frame from
// the pixel position plus the time, so the blobs drift and fold into each other.

const FS = `
precision highp float;
uniform vec2 R; uniform float T; uniform int N;
uniform vec4 C[16];      // per orb: centre x, centre y, radius (px), alpha
uniform float SEED[16];  // per orb: offsets its noise so no two orbs look alike
uniform float K[16];     // per orb: how many colour stops it uses (2 to 5)
uniform vec3 P[80];      // 5 colour stops per orb
uniform vec2 GL[16];     // per orb: glare angle (radians, clockwise) and whether to draw it (1 or 0)

// hash -> value noise -> fbm (3 layers of noise at rising frequency)
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(h(i), h(i+vec2(1.,0.)), f.x), mix(h(i+vec2(0.,1.)), h(i+vec2(1.,1.)), f.x), f.y); }
float fbm(vec2 p){ float a = .55, s = 0.; for (int i = 0; i < 3; i++){ s += a*vn(p); p = p*1.9 + vec2(1.7, 9.2); a *= .4; } return s / .87; }

void main(){
  vec2 p = vec2(gl_FragCoord.x, R.y - gl_FragCoord.y);   // pixel, y down like CSS
  vec4 o = vec4(0.);
  for (int i = 0; i < 16; i++){
    if (i >= N) break;
    vec4 c = C[i];
    vec2 d = (p - c.xy) / c.z; float l = length(d);       // position inside the orb, -1..1
    if (l > 1.) continue;

    // DOMAIN WARP: sample noise at a position that is itself pushed around by two other noise lookups.
    // Adding the time t to those lookups is what makes the colour flow.
    float t = T*.09 + SEED[i];                             // .09 = speed
    vec2 q = d*.8 + SEED[i]*3.1;                           // .8 = blob size (lower = bigger blobs)
    vec2 w = vec2(vn(q*.9 + vec2(t, -t*.7)), vn(q*.9 + vec2(5.2, 1.3) - t*.8));
    float n = smoothstep(.2, .8, fbm(q + 1.5*w + vec2(t*.4, t*.2)));   // 1.5 = how much it folds

    // map the noise value 0..1 onto the palette, blending softly between stops
    float seg = n * (K[i] - 1.);
    vec3 col = P[i*5];
    for (int j = 1; j < 5; j++){ if (float(j) < K[i]) col = mix(col, P[i*5+j], smoothstep(float(j)-1., float(j), seg)); }

    col *= .93 + .1*(1. - l*l);                 // slightly brighter middle, so it reads as round
    col += (h(floor(p)) - .5) * .07;            // fine per-pixel grain

    // GLARE: an arc and a dot, drawn here (not as SVG) so an orb in front also covers this orb's glare
    if (GL[i].y > 0.){
      float s_ = sin(GL[i].x), c_ = cos(GL[i].x);
      vec2 g = vec2(d.x*c_ + d.y*s_, -d.x*s_ + d.y*c_);      // undo the rotation toward the light
      float ang = atan(g.y, g.x), aa = 1.5 / c.z;           // aa: about one pixel, for soft edges
      float dist = (ang > -2.756 && ang < -2.151) ? abs(length(g) - .69)
        : min(length(g - vec2(-.64, -.26)), length(g - vec2(-.38, -.58)));   // round ends
      float arc = 1. - smoothstep(.035 - aa, .035 + aa, dist);
      float dot_ = 1. - smoothstep(.045 - aa, .045 + aa, length(g - vec2(-.22, -.66)));
      col = mix(col, vec3(1.), .9 * max(arc, dot_));
    }
    float a = (1. - smoothstep(1. - 1.6/c.z, 1., l)) * c.w;   // 1.6px antialiased edge
    o = vec4(col*a, a) + o*(1. - a);            // stack orbs over each other
  }
  gl_FragColor = o;
}`;

const VS = "attribute vec2 v; void main(){ gl_Position = vec4(v, 0., 1.); }";
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);

export function makeOrbGL(canvas) {
    const gl = canvas.getContext("webgl", { premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true });
    if (!gl) return null;
    const sh = (type, src) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    };
    const vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS);
    if (!vs || !fs) return null;
    const pr = gl.createProgram();
    gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    gl.useProgram(pr);

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, "v");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const u = (n) => gl.getUniformLocation(pr, n);
    const U = { R: u("R"), T: u("T"), N: u("N"), C: u("C"), S: u("SEED"), K: u("K"), P: u("P"), G: u("GL") };
    const C = new Float32Array(64), S = new Float32Array(16), K = new Float32Array(16), Pc = new Float32Array(240), Gl = new Float32Array(32);

    const draw = (orbs, t) => {
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        const n = Math.min(16, orbs.length);
        for (let i = 0; i < n; i++) {
            const o = orbs[i];
            C.set([o.x, o.y, Math.max(1, o.r), o.a], i * 4);
            S[i] = o.seed;
            K[i] = Math.min(5, o.colors.length);
            Gl[i * 2] = o.glare ?? 0;                 // glare angle in radians; null = no glare
            Gl[i * 2 + 1] = o.glare == null ? 0 : 1;
            o.colors.slice(0, 5).forEach((c, j) => Pc.set(hex(c), (i * 5 + j) * 3));
        }
        gl.uniform2f(U.R, canvas.width, canvas.height);
        gl.uniform1f(U.T, t);
        gl.uniform1i(U.N, n);
        gl.uniform4fv(U.C, C); gl.uniform1fv(U.S, S); gl.uniform1fv(U.K, K); gl.uniform3fv(U.P, Pc); gl.uniform2fv(U.G, Gl);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const destroy = () => gl.getExtension("WEBGL_lose_context")?.loseContext();
    return { draw, destroy };
}

let still = null, stillGL = null;
const cache = new Map();

/** A still orb image with the arc + dot glare. Use as <img src={orbDataUrl([...])} />. Returns null without WebGL. */
export function orbDataUrl(colors, { seed = 2.2, size = 96, time = 40, glare = true } = {}) {
    const key = [colors.join(), seed, size, time, glare].join("|");
    if (cache.has(key)) return cache.get(key);
    if (!still) { still = document.createElement("canvas"); stillGL = makeOrbGL(still); }
    if (!stillGL) return null;
    still.width = still.height = size;
    const c = size / 2, r = c - 1;
    stillGL.draw([{ x: c, y: c, r, a: 1, seed, colors, glare: glare ? 0 : null }], time);
    const out = document.createElement("canvas");
    out.width = out.height = size;
    out.getContext("2d").drawImage(still, 0, 0);
    const url = out.toDataURL();
    cache.set(key, url);
    return url;
}