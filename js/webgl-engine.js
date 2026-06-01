class WebGLEngine {
  constructor(id) {
    this.canvas = document.getElementById(id);
    this.gl = this.canvas.getContext('webgl');
    this.particles = [];
    this.mouse = { x: 0, y: 0, active: false };
    this.time = 0;
    this.dpr = Math.min(devicePixelRatio || 1, 2);
    this.N = 100;
    this.init();
  }
  init() {
    this.resize();
    addEventListener('resize', () => this.resize());
    addEventListener('mousemove', e => { this.mouse.x = e.clientX * this.dpr; this.mouse.y = e.clientY * this.dpr; this.mouse.active = true; });
    if (!this.gl) { this.ctx = this.canvas.getContext('2d'); }
    for (let i = 0; i < this.N; i++) this.particles.push(this.mkP());
    if (this.gl) this.initGL();
    this.loop();
  }
  resize() {
    this.W = innerWidth; this.H = innerHeight;
    this.canvas.width = this.W * this.dpr; this.canvas.height = this.H * this.dpr;
    this.canvas.style.width = this.W + 'px'; this.canvas.style.height = this.H + 'px';
    if (this.gl) this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
  }
  mkP() {
    const s = Math.random() * 0.3 + 0.6;
    return { x: Math.random() * this.canvas.width, y: Math.random() * this.canvas.height, vx: (Math.random() - 0.5) * 0.6, vy: (Math.random() - 0.5) * 0.6, sz: Math.random() * 2.5 + 1, r: s, g: s, b: s + Math.random() * 0.12, a: Math.random() * 0.4 + 0.2, ph: Math.random() * 6.28, ps: Math.random() * 0.02 + 0.008, en: 0 };
  }
  initGL() {
    const gl = this.gl;
    const vs = `attribute vec2 p;attribute float s;attribute vec4 c;uniform vec2 r;varying vec4 vc;void main(){gl_Position=vec4((p/r)*2.0-1.0,0,1)*vec4(1,-1,1,1);gl_PointSize=s;vc=c;}`;
    const fs = `precision mediump float;varying vec4 vc;void main(){float d=distance(gl_PointCoord,vec2(.5));if(d>.5)discard;float a=smoothstep(.5,.1,d);gl_FragColor=vec4(vc.rgb,vc.a*(a+exp(-d*4.)*.5));}`;
    const vl = `attribute vec2 p;attribute vec4 c;uniform vec2 r;varying vec4 vc;void main(){gl_Position=vec4((p/r)*2.0-1.0,0,1)*vec4(1,-1,1,1);vc=c;}`;
    const fl = `precision mediump float;varying vec4 vc;void main(){gl_FragColor=vc;}`;
    this.pp = this.mkProg(vs, fs); this.lp = this.mkProg(vl, fl);
    this.bufs = { pp: gl.createBuffer(), ps: gl.createBuffer(), pc: gl.createBuffer(), lp: gl.createBuffer(), lc: gl.createBuffer() };
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  }
  mkProg(v, f) {
    const gl = this.gl, vs = gl.createShader(gl.VERTEX_SHADER), fs = gl.createShader(gl.FRAGMENT_SHADER);
    gl.shaderSource(vs, v); gl.compileShader(vs); gl.shaderSource(fs, f); gl.compileShader(fs);
    const p = gl.createProgram(); gl.attachShader(p, vs); gl.attachShader(p, fs); gl.linkProgram(p); return p;
  }
  update() {
    const w = this.canvas.width, h = this.canvas.height;
    for (const p of this.particles) {
      p.ph += p.ps; p.a = 0.2 + Math.sin(p.ph * 0.7) * 0.15 + 0.15;
      const ang = Math.sin(p.x * 0.003 + this.time * 0.4) * Math.cos(p.y * 0.003 + this.time * 0.3) * Math.PI;
      p.vx += Math.cos(ang) * 0.015; p.vy += Math.sin(ang) * 0.015;
      if (this.mouse.active) {
        const dx = this.mouse.x - p.x, dy = this.mouse.y - p.y, d = Math.sqrt(dx * dx + dy * dy);
        if (d < 180 * this.dpr) { const f = (180 * this.dpr - d) / (180 * this.dpr) * 0.025; p.vx += dx / d * f; p.vy += dy / d * f; p.en = Math.min(1, p.en + 0.04); }
      }
      p.r = 0.6 + p.en * 0.3; p.g = 0.6 + p.en * 0.35; p.b = 0.7 + p.en * 0.25; p.en = Math.max(0, p.en - 0.004);
      p.vx *= 0.98; p.vy *= 0.98; p.x += p.vx; p.y += p.vy;
      if (p.x < 0) p.x = w; if (p.x > w) p.x = 0; if (p.y < 0) p.y = h; if (p.y > h) p.y = 0;
    }
  }
  renderGL() {
    const gl = this.gl; gl.clearColor(0.035, 0.035, 0.05, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    const cd = 140 * this.dpr, lp = [], lc = [];
    for (let i = 0; i < this.particles.length; i++) for (let j = i + 1; j < this.particles.length; j++) {
      const a = this.particles[i], b = this.particles[j], dx = a.x - b.x, dy = a.y - b.y, d = Math.sqrt(dx * dx + dy * dy);
      if (d < cd) { const al = (1 - d / cd) * 0.12; lp.push(a.x, a.y, b.x, b.y); const r = (a.r + b.r) / 2, g = (a.g + b.g) / 2, bl = (a.b + b.b) / 2; lc.push(r, g, bl, al, r, g, bl, al); }
    }
    if (lp.length) {
      gl.useProgram(this.lp); gl.uniform2f(gl.getUniformLocation(this.lp, 'r'), this.canvas.width, this.canvas.height);
      this.bindAttr(this.lp, 'p', this.bufs.lp, new Float32Array(lp), 2);
      this.bindAttr(this.lp, 'c', this.bufs.lc, new Float32Array(lc), 4);
      gl.drawArrays(gl.LINES, 0, lp.length / 2);
    }
    gl.useProgram(this.pp); gl.uniform2f(gl.getUniformLocation(this.pp, 'r'), this.canvas.width, this.canvas.height);
    const pos = [], sz = [], col = [];
    for (const p of this.particles) { pos.push(p.x, p.y); sz.push(p.sz * this.dpr * 3); col.push(p.r, p.g, p.b, p.a); }
    this.bindAttr(this.pp, 'p', this.bufs.pp, new Float32Array(pos), 2);
    this.bindAttr(this.pp, 's', this.bufs.ps, new Float32Array(sz), 1);
    this.bindAttr(this.pp, 'c', this.bufs.pc, new Float32Array(col), 4);
    gl.drawArrays(gl.POINTS, 0, this.particles.length);
  }
  bindAttr(prog, name, buf, data, size) {
    const gl = this.gl, loc = gl.getAttribLocation(prog, name);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
  }
  render2D() {
    const c = this.ctx; c.fillStyle = 'rgba(9,9,13,1)'; c.fillRect(0, 0, this.canvas.width, this.canvas.height);
    const cd = 140 * this.dpr;
    for (let i = 0; i < this.particles.length; i++) for (let j = i + 1; j < this.particles.length; j++) {
      const a = this.particles[i], b = this.particles[j], dx = a.x - b.x, dy = a.y - b.y, d = Math.sqrt(dx * dx + dy * dy);
      if (d < cd) { c.beginPath(); c.strokeStyle = `rgba(180,190,210,${(1 - d / cd) * 0.12})`; c.lineWidth = 0.5; c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); }
    }
    for (const p of this.particles) { c.beginPath(); const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.sz * this.dpr * 3); g.addColorStop(0, `rgba(${p.r * 255 | 0},${p.g * 255 | 0},${p.b * 255 | 0},${p.a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.arc(p.x, p.y, p.sz * this.dpr * 3, 0, Math.PI * 2); c.fill(); }
  }
  loop() { this.time += 0.016; this.update(); this.gl ? this.renderGL() : this.render2D(); requestAnimationFrame(() => this.loop()); }
  burst(x, y) {
    for (let i = 0; i < 6; i++) { const a = (Math.PI * 2 / 6) * i, p = this.mkP(); p.x = x * this.dpr; p.y = y * this.dpr; p.vx = Math.cos(a) * 2.5; p.vy = Math.sin(a) * 2.5; p.en = 1; p.a = 0.8; this.particles.push(p); }
    while (this.particles.length > this.N + 40) this.particles.shift();
  }
}
const webglEngine = new WebGLEngine('webgl-canvas');
