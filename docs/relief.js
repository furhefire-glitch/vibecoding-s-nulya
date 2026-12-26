// Пластик: обычный рисунок превращается в карту высот, а свет считает видеокарта. Без библиотек.
window.Relief = (() => {
  const G = 3; // самый крутой склон, который помещается в карту

  // точное расстояние до края фигуры (Фельценшвальб), по одной строке
  function line(f, n, off, step, v, z, g) {
    for (let i = 0; i < n; i++) g[i] = f[off + i * step];
    let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20;
    for (let q = 1; q < n; q++) { let s; do { const r = v[k]; s = (g[q] - g[r] + q * q - r * r) / (q - r) / 2; } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = 1e20; }
    for (let q = 0, j = 0; q < n; q++) { while (z[j + 1] < q) j++; const r = v[j]; f[off + q * step] = g[r] + (q - r) * (q - r); }
  }

  // layers: { draw(ctx), h: высота, bev: скругление, color: [r,g,b], cut: выдавить внутрь, box: [x,y,w,h] }
  function bake(w, h, dpr, base, layers) {
    const W = Math.round(w * dpr), H = Math.round(h * dpr), hgt = new Float32Array(W * H), col = new Uint8Array(W * H * 4), nor = new Uint8Array(W * H * 4);
    for (let i = 0; i < W * H; i++) { if (base) { col[i * 4] = base[0]; col[i * 4 + 1] = base[1]; col[i * 4 + 2] = base[2]; col[i * 4 + 3] = 255; } else { const c = layers[0].color; col[i * 4] = c[0]; col[i * 4 + 1] = c[1]; col[i * 4 + 2] = c[2]; } }
    const cv = document.createElement('canvas'), ctx = cv.getContext('2d', { willReadFrequently: true });
    for (const L of layers) {
      const b = L.box || [0, 0, w, h], x0 = Math.max(0, Math.floor(b[0] * dpr)), y0 = Math.max(0, Math.floor(b[1] * dpr)), bw = Math.min(W, Math.ceil((b[0] + b[2]) * dpr)) - x0, bh = Math.min(H, Math.ceil((b[1] + b[3]) * dpr)) - y0; if (bw < 2 || bh < 2) continue;
      cv.width = bw; cv.height = bh; ctx.setTransform(dpr, 0, 0, dpr, -x0, -y0); ctx.fillStyle = ctx.strokeStyle = '#000'; ctx.lineCap = ctx.lineJoin = 'round'; L.draw(ctx);
      const a = ctx.getImageData(0, 0, bw, bh).data, n = bw * bh, f = new Float64Array(n), m = Math.max(bw, bh), v = new Int32Array(m), z = new Float64Array(m + 1), g = new Float64Array(m);
      for (let i = 0; i < n; i++) { const t = a[i * 4 + 3] / 255; f[i] = t >= 1 ? 1e10 : t > .5 ? (t - .5) * (t - .5) : 0; }
      for (let x = 0; x < bw; x++) line(f, bh, x, bw, v, z, g); for (let y = 0; y < bh; y++) line(f, bw, y * bw, 1, v, z, g);
      const bev = L.bev * dpr, up = L.h * dpr;
      for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) { const i = y * bw + x, t = a[i * 4 + 3] / 255; if (!t) continue; const j = (y + y0) * W + x + x0, d = Math.min(Math.sqrt(f[i]) / bev, 1), p = Math.sqrt(1 - (1 - d) * (1 - d)) * up;
        if (L.cut) hgt[j] -= p; else if (p + (L.on || 0) * dpr > hgt[j]) hgt[j] = p + (L.on || 0) * dpr;
        if (L.color) { const k = j * 4; if (!base && col[k + 3] < t * 255) col[k + 3] = t * 255; for (let c = 0; c < 3; c++) col[k + c] += (L.color[c] - col[k + c]) * t; } }
    }
    // лёгкое сглаживание, чтобы на пологих местах не было ступенек
    { const t = new Float32Array(hgt.length); for (let k = 0; k < 2; k++) { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; t[i] = (hgt[x ? i - 1 : i] + 2 * hgt[i] + hgt[x < W - 1 ? i + 1 : i]) / 4; } for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; hgt[i] = (t[y ? i - W : i] + 2 * t[i] + t[y < H - 1 ? i + W : i]) / 4; } } }
    let top = 1; for (let i = 0; i < hgt.length; i++) if (hgt[i] > top) top = hgt[i];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, c = hgt[i], l = x ? hgt[i - 1] : c, r = x < W - 1 ? hgt[i + 1] : c, u = y ? hgt[i - W] : c, d = y < H - 1 ? hgt[i + W] : c, k = i * 4;
      nor[k] = 127.5 + Math.max(-G, Math.min(G, (r - l) / 2)) / G * 127.5; nor[k + 1] = 127.5 + Math.max(-G, Math.min(G, (d - u) / 2)) / G * 127.5; nor[k + 2] = Math.max(0, c / top) * 255; nor[k + 3] = 255; }
    return { W, H, w, h, top: top / dpr, col, nor };
  }

  const VS = `#version 300 es
in vec2 p; uniform vec2 uC,uS,uRes; uniform float uRot; out vec2 vUv,vPx;
void main(){ vUv=p+.5; vec2 q=p*uS; float c=cos(uRot),s=sin(uRot); q=vec2(q.x*c-q.y*s,q.x*s+q.y*c)+uC; vPx=q; gl_Position=vec4(q/uRes*vec2(2,-2)+vec2(-1,1),0,1); }`;
  const FS = `#version 300 es
precision highp float; in vec2 vUv,vPx; out vec4 o;
uniform sampler2D uCol,uNor; uniform vec3 uL; uniform vec2 uTex,uTilt; uniform float uTop,uRot,uMode,uA,uBlur,uZ;
float hs(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
void main(){
  if(uMode>.5){ float a=textureLod(uCol,vUv,uBlur).a; o=vec4(.0,.06,.07,a*uA); return; }
  vec4 c=texture(uCol,vUv), d=texture(uNor,vUv); float h=d.b*uTop;
  vec3 n=normalize(vec3(-(d.rg-.5)*${(2 * G).toFixed(1)}+uTilt,1.));
  vec3 L=uL-vec3(vPx,h+uZ); float far=length(L.xy); float cs=cos(-uRot),sn=sin(-uRot); L.xy=vec2(L.x*cs-L.y*sn,L.x*sn+L.y*cs); L=normalize(L);
  float ln=max(length(L.xy),.001), rise=L.z/ln, sh=1.; vec2 go=L.xy/ln/uTex;
  for(int i=1;i<=14;i++){ float t=float(i)*1.7+hs(vPx)*1.2; float over=textureLod(uNor,vUv+go*t,0.).b*uTop-h-t*rise; sh=min(sh,1.-clamp(over*.55,0.,1.)); }
  float ao=1.-clamp((textureLod(uNor,vUv,3.5).b-d.b)*uTop*.085,0.,.5);
  vec3 a=pow(c.rgb,vec3(2.2)); float dif=clamp(dot(n,L)*.86+.14,0.,1.)*mix(.12,1.,sh);
  float near=mix(.8,1.13,exp(-far*far/420000.));
  vec3 lit=a*(.36*ao+.8*dif*near)+a*a*.1*(1.-dif);
  vec3 e=normalize(L+vec3(0,0,1)); float s=max(dot(n,e),0.); lit+=(pow(s,70.)*.42+pow(s,14.)*.05)*sh*near*(1.-.6*step(.999,n.z));
  o=vec4(pow(lit,vec3(1./2.2))+(hs(vPx+.5)-.5)/200.,c.a*uA);
}`;

  function stage(canvas) {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' }); if (!gl) return null;
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
    const P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(P)); gl.useProgram(P);
    const U = {}; for (let i = 0, n = gl.getProgramParameter(P, gl.ACTIVE_UNIFORMS); i < n; i++) { const u = gl.getActiveUniform(P, i).name; U[u] = gl.getUniformLocation(P, u); }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-.5, -.5, .5, -.5, -.5, .5, .5, .5]), gl.STATIC_DRAW); const at = gl.getAttribLocation(P, 'p'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.uniform1i(U.uCol, 0); gl.uniform1i(U.uNor, 1); let w = 1, h = 1;
    const tex = (d, W, H) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
    return { gl, lost: () => gl.isContextLost(),
      size(W, H, dpr) { w = W; h = H; canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform2f(U.uRes, W, H); },
      load: b => ({ ...b, c: tex(b.col, b.W, b.H), n: tex(b.nor, b.W, b.H), col: null, nor: null }), free: b => { if (b) { gl.deleteTexture(b.c); gl.deleteTexture(b.n); } },
      light(x, y, z) { gl.uniform3f(U.uL, x, y, z); },
      draw(b, o = {}) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, b.c); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, b.n); const s = o.s ?? 1; gl.uniform2f(U.uC, o.x ?? w / 2, o.y ?? h / 2); gl.uniform2f(U.uS, b.w * s, b.h * s); gl.uniform2f(U.uTex, b.w * s, b.h * s); gl.uniform1f(U.uTop, b.top * s); gl.uniform1f(U.uRot, o.r ?? 0); gl.uniform1f(U.uMode, o.shadow ? 1 : 0); gl.uniform1f(U.uA, o.a ?? 1); gl.uniform1f(U.uBlur, o.blur ?? 0); gl.uniform1f(U.uZ, o.z ?? 0); gl.uniform2f(U.uTilt, o.tx ?? 0, o.ty ?? 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } };
  }
  return { bake, stage };
})();
