// The opening scene: the logo stands on a dark counter and one lamp lights it. The shadows are traced for every pixel, so
// they turn as the lamp follows the pointer. Where WebGL 2 is missing, or less motion is asked for, the plain logo stays.
(() => {
  const canvas = document.getElementById('light'), lamp = document.getElementById('lamp'), still = matchMedia('(prefers-reduced-motion:reduce)').matches
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power' }); if (!gl) return
  const VERT = '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'
  const FRAG = `#version 300 es
precision highp float;
uniform sampler2D tex;uniform vec2 res,lamp;uniform vec4 box;uniform float pow_,beam,beamOn,t,drop,k;out vec4 o;
vec2 uv(vec2 p){return (vec2(128.,101.)+(p-box.xy)/box.z*768.)/vec2(1024.,512.);}
float letters(vec2 p,float l){return textureLod(tex,uv(p),l).r;}
float hash(float n){return fract(sin(n*127.1)*43758.5453);}
float hash2(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453);}
void main(){
  vec2 p=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y);vec2 d=lamp-p;float r=length(d)/box.z;
  // walk from here to the lamp; a letter blocks the light while the ray is still lower than the letter is tall
  float grain=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));float shade=0.;
  for(int i=0;i<36;i++){float s=(float(i)+grain)/36.*.62;float low=1.-smoothstep(.30,.62,s);shade=max(shade,letters(p+d*s,.6+s*6.)*low*smoothstep(0.,.02,s));}
  float open=1.-shade*.97;
  float fall=pow_/(1.+r*r*11.);vec3 warm=mix(vec3(1.,.17,.012),vec3(1.,.66,.42),smoothstep(.3,1.,fall));
  // the counter: barcode bars pressed into it, seen only where light grazes them
  float w=box.z/150.,col=floor(p.x/w),bar=step(.52,hash(col+floor(hash(floor(col/3.))*9.)));float edge=smoothstep(0.,.18,fract(p.x/w));
  vec3 c=vec3(.0042)+warm*fall*open*(.20+.15*bar*edge);
  // the scanner line
  float bx=abs(p.x-beam),core=exp(-bx/(1.6*k)),halo=exp(-bx/(70.*k));
  c+=beamOn*(vec3(1.,.12,.02)*core*1.5+vec3(1.,.2,.03)*halo*(.07+.16*bar));
  // letters: flat faces with a lit rim towards the lamp
  float m=smoothstep(.35,.65,letters(p,0.));
  if(m>0.){float e=box.z/190.;vec2 g=vec2(letters(p+vec2(e,0.),2.)-letters(p-vec2(e,0.),2.),letters(p+vec2(0.,e),2.)-letters(p-vec2(0.,e),2.));
    float rim=max(dot(normalize(d+1e-3),-g),0.);float back=max(dot(normalize(d+1e-3),g),0.);
    vec3 f=vec3(.93,.925,.91)*(.15+.74*pow_*exp(-r*r*2.))*mix(vec3(1.),warm,.12)*(1.-back*.7)+warm*rim*fall*2.2+beamOn*vec3(1.,.24,.06)*(core*1.2+halo*.55);
    c=mix(c,f,m);}
  // the dot, which is the lamp's home
  vec2 q=p+vec2(0.,drop);float dot_=textureLod(tex,uv(q),0.).g,near=textureLod(tex,uv(q),5.2).g;
  c+=vec3(1.,.2,.0)*near*(.25+.8*pow_);
  // dust in the light
  vec2 cell=p/(46.*k)+vec2(t*.05,-t*.09),id=floor(cell),in_=fract(cell)-.5,off=vec2(hash2(id),hash2(id+7.))-.5;
  c+=warm*fall*open*(1.-m)*smoothstep(.034,.0,length(in_-off*.8))*step(.62,hash2(id+3.))*(.55+.45*sin(t*1.7+hash2(id)*40.));
  c=1.-exp(-c*1.55);c=pow(c,vec3(.4545));c=mix(c,vec3(1.,.282+.05*pow_,.0+.06*pow_),smoothstep(.35,.65,dot_));o=vec4(c+(grain-.5)/200.,1.);
}`
  const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s }
  const prog = gl.createProgram(); gl.attachShader(prog, make(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, make(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn('light', gl.getProgramInfoLog(prog)); return }
  gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(prog, 'a'), 2, gl.FLOAT, false, 0, 0)
  // letters in red, the dot in green
  const art = document.createElement('canvas'); art.width = 1024; art.height = 512; const c = art.getContext('2d'), scale = 768 / 311.9
  c.fillStyle = '#000'; c.fillRect(0, 0, 1024, 512); c.setTransform(scale, 0, 0, scale, 128 - 45.7 * scale, 101 - 36.2 * scale)
  document.querySelectorAll('#logo path').forEach((path, i) => { c.fillStyle = i ? '#0f0' : '#f00'; c.fill(new Path2D(path.getAttribute('d'))) })
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, art); gl.generateMipmap(gl.TEXTURE_2D)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  const u = Object.fromEntries(['res', 'lamp', 'box', 'pow_', 'beam', 'beamOn', 't', 'drop', 'k'].map((n) => [n, gl.getUniformLocation(prog, n)]))
  let ratio = 1, box, home, at, aim = null, quality = Math.min(devicePixelRatio || 1, innerWidth < 700 ? 1.6 : 1.35), begin = 0, seen = true, frame = 0, slow = 0, last = 0
  const measure = () => {
    const a = canvas.parentElement.getBoundingClientRect(), b = lamp.getBoundingClientRect(); ratio = quality
    canvas.width = Math.max(1, Math.round(a.width * ratio)); canvas.height = Math.max(1, Math.round(a.height * ratio)); gl.viewport(0, 0, canvas.width, canvas.height)
    box = [(b.left - a.left) * ratio, (b.top - a.top) * ratio, b.width * ratio, b.height * ratio]; home = [box[0] + box[2] * .44, box[1] + box[3] * .1]; at ??= [...home]
  }
  const ease = (x) => 1 - (1 - x) ** 3
  const draw = (now) => {
    frame = 0; begin ||= now; const s = still ? 9 : (now - begin) / 1000
    // the dot falls into place, then the lamp catches: two flickers and a steady light
    const fall = Math.min(s / .55, 1), drop = still ? 0 : (1 - fall * fall) * box[3] * 1.6
    const lit = s < .6 ? 0 : s < .68 ? .7 : s < .76 ? .1 : s < .86 ? .55 : s < .93 ? .25 : ease(Math.min((s - .93) / 1.3, 1))
    const sway = [home[0] + Math.sin(s * .52 + 2.2) * box[2] * .34, home[1] + (Math.cos(s * .37) * .2 - .1) * box[3]]
    const to = aim ? [aim[0] * ratio, Math.min(aim[1] * ratio, box[1] + box[3] * 1.02)] : s < 1.4 ? home : sway, soft = still ? 1 : aim ? .09 : .02
    at[0] += (to[0] - at[0]) * soft; at[1] += (to[1] - at[1]) * soft
    const pass = still ? -1 : ((s - 2.6) % 8.5) / 1.9, on = pass >= 0 && pass <= 1 && s > 2.6 ? Math.sin(pass * Math.PI) ** .5 : 0
    gl.uniform2f(u.res, canvas.width, canvas.height); gl.uniform2f(u.lamp, ...at); gl.uniform4f(u.box, ...box); gl.uniform1f(u.pow_, lit * (1 + Math.sin(s * 9.1) * .012)); gl.uniform1f(u.t, s); gl.uniform1f(u.k, ratio)
    gl.uniform1f(u.beam, canvas.width * (1.05 - 1.1 * Math.min(Math.max(pass, 0), 1))); gl.uniform1f(u.beamOn, on); gl.uniform1f(u.drop, drop); gl.drawArrays(gl.TRIANGLES, 0, 3)
    if (still) return
    // a phone that cannot keep up gets fewer pixels, not a stuttering light
    if (last && now - last > 30 && now - last < 400 && s > 1) { if (++slow > 24 && quality > .6) { quality *= .75; slow = 0; at = null; measure() } } else if (slow) slow -= .5
    last = now; if (seen && !document.hidden) frame = requestAnimationFrame(draw)
  }
  const wake = () => { if (!frame && seen && !document.hidden) { last = 0; frame = requestAnimationFrame(draw) } }
  measure(); document.documentElement.classList.add('lit'); wake()
  new ResizeObserver(() => { at = null; measure(); wake() }).observe(canvas.parentElement)
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake() }).observe(canvas)
  document.addEventListener('visibilitychange', wake)
  canvas.addEventListener('webglcontextlost', () => document.documentElement.classList.remove('lit'))
  let rest = 0
  if (!still) canvas.parentElement.addEventListener('pointermove', (e) => { const a = canvas.getBoundingClientRect(); aim = [e.clientX - a.left, e.clientY - a.top]; clearTimeout(rest); rest = setTimeout(() => { aim = null }, e.pointerType === 'mouse' ? 6000 : 1600) })
})()
