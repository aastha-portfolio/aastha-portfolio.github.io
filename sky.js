// clouds that swirl and bloom blue wherever the mouse goes (a small fluid simulation)
// 'sky' paints the clouds on the intro, 'ink' is the same swirl, see-through, behind the rest of the page
const fluid = (cv, ink) => {
  if (!cv || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const gl = cv.getContext('webgl2', { alpha: ink, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
  if (!gl || !gl.getExtension('EXT_color_buffer_float')) { cv.remove(); return; }
  gl.getExtension('OES_texture_float_linear');
  if (ink) document.documentElement.classList.add('fluid');
  const dark = ink ? [...document.querySelectorAll('.auto,.draftly')] : [], intro = document.querySelector('.intro');
  const vs = `#version 300 es
  in vec2 p;out vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
  const head = `#version 300 es
  precision highp float;in vec2 v;out vec4 o;uniform sampler2D a,b;uniform vec2 px;uniform float dt,asp,k;`;
  const mk = src => {
    const pr = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, head + src]].forEach(([t, s]) => {
      const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(sh));
      gl.attachShader(pr, sh);
    });
    gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr);
    const u = {}; for (let i = 0; i < gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(pr, i).name; u[n] = gl.getUniformLocation(pr, n); }
    return { pr, u };
  };
  const P = {
    adv: mk(`void main(){vec2 c=v-dt*texture(a,v).xy*vec2(1.,asp);o=texture(b,c)*k;}`),
    splat: mk(`uniform vec2 at;uniform vec4 val;uniform float r;void main(){vec2 d=v-at;d.y/=asp;o=texture(a,v)+val*exp(-dot(d,d)/r);}`),
    div: mk(`void main(){float l=texture(a,v-vec2(px.x,0)).x,r=texture(a,v+vec2(px.x,0)).x,t=texture(a,v+vec2(0,px.y)).y,q=texture(a,v-vec2(0,px.y)).y;o=vec4(.5*(r-l+t-q));}`),
    prs: mk(`void main(){float l=texture(a,v-vec2(px.x,0)).x,r=texture(a,v+vec2(px.x,0)).x,t=texture(a,v+vec2(0,px.y)).x,q=texture(a,v-vec2(0,px.y)).x;o=vec4((l+r+t+q-texture(b,v).x)*.25);}`),
    grd: mk(`void main(){float l=texture(b,v-vec2(px.x,0)).x,r=texture(b,v+vec2(px.x,0)).x,t=texture(b,v+vec2(0,px.y)).x,q=texture(b,v-vec2(0,px.y)).x;o=vec4(texture(a,v).xy-.5*vec2(r-l,t-q),0,1);}`),
    show: mk(`uniform sampler2D c;uniform float T,ia;
      float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      void main(){vec2 s=asp>ia?vec2(1.,ia/asp):vec2(asp/ia,1.);
      vec2 vel=texture(a,v).xy;float d=texture(b,v).x;d=1.-exp(-d*1.35);
      vec2 w=vec2(n(v*4.+T*.05),n(v*4.+9.-T*.04))-.5;
      vec2 q=(v-.5)*s*.94+.5+w*.022+vec2(sin(T*.05)*.014,0.)-vel*.09;
      vec3 k0=texture(c,vec2(q.x,1.-q.y)).rgb;
      float l=dot(k0,vec3(.3,.5,.2));
      vec3 ink=mix(vec3(.23,.42,1.),vec3(.62,.86,1.),smoothstep(.72,1.,l));
      vec3 col=mix(k0,ink,d*.78);col+=vec3(.10,.09,.02)*d*(1.-d)*2.;
      o=vec4(col,1.);}`),
  };
  // blue ink on light sections, a pale glow on the blue and black ones
  if (ink) P.show = mk(`uniform float T;uniform vec4 dk;
    void main(){vec2 vel=texture(a,v).xy;float d=1.-exp(-texture(b,v).x*1.35);
    float k=max(step(dk.x,v.y)*step(v.y,dk.y),step(dk.z,v.y)*step(v.y,dk.w));
    vec3 lit=mix(vec3(.52,.72,1.),vec3(.20,.38,1.),smoothstep(.1,.85,d)),glow=mix(vec3(.35,.5,1.),vec3(.72,.86,1.),d);
    float al=d*mix(.5,.42,k)*(1.+.25*clamp(length(vel),0.,1.));
    o=vec4(mix(lit,glow,k)*al,al);}`);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const fbo = (w, h) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(x => gl.texParameteri(gl.TEXTURE_2D, ...x));
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h };
  };
  const two = (w, h) => { const o = { r: fbo(w, h), w: fbo(w, h), swap() { [o.r, o.w] = [o.w, o.r]; } }; return o; };
  const V = two(160, 100), D = two(400, 250), Pz = two(160, 100), Dv = fbo(160, 100);
  let asp = 1.6;
  const run = (p, out, tex, set) => {
    gl.useProgram(p.pr); gl.bindFramebuffer(gl.FRAMEBUFFER, out ? out.f : null);
    gl.viewport(0, 0, out ? out.w : cv.width, out ? out.h : cv.height);
    tex.forEach(([n, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(p.u[n], i); });
    gl.uniform1f(p.u.asp, asp); if (p.u.px) gl.uniform2f(p.u.px, 1 / 160, 1 / 100);
    set && set(p.u); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const splat = (x, y, dx, dy, amt) => {
    run(P.splat, V.w, [['a', V.r.t]], u => { gl.uniform2f(u.at, x, y); gl.uniform4f(u.val, dx, dy, 0, 0); gl.uniform1f(u.r, .0035); }); V.swap();
    run(P.splat, D.w, [['a', D.r.t]], u => { gl.uniform2f(u.at, x, y); gl.uniform4f(u.val, amt, 0, 0, 0); gl.uniform1f(u.r, .0042); }); D.swap();
  };
  const tex = gl.createTexture(), img = new Image();
  let ready = false, ia = 1.5, seen = true, raf = 0, last = 0, idle = 0;
  const q = []; let mx = null, my = null;
  const over = (cx, cy) => {
    if (!seen || (ink && intro && intro.getBoundingClientRect().bottom > cy)) { mx = null; return; }
    const r = cv.getBoundingClientRect(), x = (cx - r.left) / r.width, y = 1 - (cy - r.top) / r.height;
    if (y < 0 || y > 1) { mx = null; return; }
    if (mx !== null) { const c = d => Math.max(-.9, Math.min(.9, d * 14)); q.push([x, y, c(x - mx), c(y - my), Math.min(.3, .05 + Math.hypot(x - mx, y - my) * 5)]); }
    mx = x; my = y; idle = 0; if (ink) go();
  };
  addEventListener('pointermove', e => { if (e.pointerType !== 'touch') over(e.clientX, e.clientY); }, { passive: true });
  addEventListener('touchstart', () => { mx = null; }, { passive: true });
  addEventListener('touchmove', e => over(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
  const size = () => { const r = cv.getBoundingClientRect(), s = Math.min(1, (ink ? 800 : 1500) / r.width); cv.width = r.width * s; cv.height = r.height * s; asp = r.width / r.height; };
  const frame = now => {
    raf = 0; if (!seen || document.hidden) return;
    const dt = Math.min(.033, (now - last) / 1000 || .016); last = now; idle += dt;
    q.splice(0, q.length - 6); while (q.length) splat(...q.shift());
    // a slow drifting puff keeps it alive when nobody is moving (and on phones)
    if (!ink && idle > 1.2) { const t = now / 1000; splat(.5 + .4 * Math.sin(t * .45), .5 + .36 * Math.cos(t * .62), .05 * Math.cos(t * .45), -.05 * Math.sin(t * .62), .035); }
    run(P.adv, V.w, [['a', V.r.t], ['b', V.r.t]], u => { gl.uniform1f(u.dt, dt); gl.uniform1f(u.k, .982); }); V.swap();
    run(P.div, Dv, [['a', V.r.t]]);
    for (let i = 0; i < 12; i++) { run(P.prs, Pz.w, [['a', Pz.r.t], ['b', Dv.t]]); Pz.swap(); }
    run(P.grd, V.w, [['a', V.r.t], ['b', Pz.r.t]]); V.swap();
    run(P.adv, D.w, [['a', V.r.t], ['b', D.r.t]], u => { gl.uniform1f(u.dt, dt); gl.uniform1f(u.k, .984); }); D.swap();
    run(P.show, null, [['a', V.r.t], ['b', D.r.t], ['c', tex]], u => { gl.uniform1f(u.T, now / 1000); gl.uniform1f(u.ia, ia); if (u.dk) { const h = innerHeight, z = i => { const b = dark[i] && dark[i].getBoundingClientRect(); return b ? [1 - b.bottom / h, 1 - b.top / h] : [2, 2]; }; gl.uniform4f(u.dk, ...z(0), ...z(1)); } });
    cv.style.opacity = 1;
    // the ink has faded: rest until the next move
    if (ink && idle > 5) { mx = null; return; }
    go();
  };
  const go = () => { if (ready && seen && !raf) raf = requestAnimationFrame(frame); };
  if (ink) { ready = true; size(); }
  img.onload = () => {
    ia = img.width / img.height; gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT], [gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT]].forEach(x => gl.texParameteri(gl.TEXTURE_2D, ...x));
    ready = true; size(); go();
  };
  if (!ink) img.src = 'assets/clouds.webp';
  cv.addEventListener('webglcontextlost', () => { ready = false; cv.style.display = 'none'; });
  addEventListener('resize', size); document.addEventListener('visibilitychange', go);
  new IntersectionObserver(e => { seen = e[0].isIntersecting; go(); }).observe(cv);
};
fluid(document.querySelector('[data-sky]'), false);
fluid(document.querySelector('[data-ink]'), true);
