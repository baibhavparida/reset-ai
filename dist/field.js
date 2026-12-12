/* ResEt | A family of parametric particle surfaces. All positions are in object space. */
(function () {
  'use strict';
  const { sin, cos, pow, exp, PI, min, max } = Math, tau = PI * 2;
  function build(count) {
    let seed = 6249;
    const rand = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
    const normal = () => (rand()+rand()+rand()+rand()-2)*1.7;
    const data = new Float32Array(count * 12);
    for (let i=0; i<count; i++) {
      const line = i<count*.24, index = i%1500;
      const u=line?index/1500:rand(), t=tau*u, a=line?Math.floor(i/1500)*2.393:rand()*tau, s=line?.42:rand(), f=rand(), dust=!line&&f>.959, speck=f>.82;
      const strand = f<.36, fibers=f<.075;
      const v = line?a:strand ? (Math.floor(a*8)/8+normal()*(fibers?.001:.017)) : a;
      const b = v + 2*t + .43*sin(t*3+v) + .17*sin(2*t+v*4);
      const offset = line ? .06+.08*cos(a)+.12*sin(t*4+a) : normal()*(strand ? (fibers?.003:.023) : speck?.29:.076);
      const w = (.74+.14*sin(t*3+1.8)+.13*cos(t*4+1)+.045*sin(v*7+3*t)+.023*cos(v*13-t*3))*(1+offset);
      const axis = 2.03+.88*cos(3*t+.2);
      const r = axis + w * cos(b);
      let x=r*cos(t*2), y=r*sin(t*2), z=1.26*sin(3*t+.2)+w*sin(b)*1.2;
      const tx=x, ty=y;
      x=.92*tx-.392*ty; y=.392*tx+.92*ty;
      const noise = normal()*.04;
      const angle = t*2.5 + (v>PI?PI:0) + noise;
      const rod = f<.14;
      const r2 = rod ? 1.28*(v%PI/PI*2-1): 1.28+normal()*(speck?.3:.105);
      const h= (u-.5)*6.7 + (rod?0:noise*3) ;
      const x2 = r2*sin(angle), y2 = h, z2 = r2*cos(angle);
      const a3 = v+t, tor = 2.08+.79*cos(a3)+.21*sin(4*t+v);
      let x3=tor*cos(t)+offset, y3=tor*sin(t)+offset;
      const z3 = 1.06*sin(a3)+.76*cos(t*4+.5*v)+offset;
      const id = i*12;
      if (dust) {
        x=normal()*3.45; y=normal()*3.3; z=normal()*2;
      }
      data[id]=x; data[id+1]=y; data[id+2]=z;
      data[id+3]=dust?x:.78*x2+.62*y2;
      data[id+4]=dust?y:.78*y2-.62*x2;
      data[id+5]=dust?z:z2;
      data[id+6]=dust?x:x3*.96-.28*z3;
      data[id+7]=dust?y:y3*.54+z3*.84;
      data[id+8]=dust?z:z3*.52-y3*.80;
      data[id+9]=t; data[id+10]=s;
      data[id+11]=dust?-1:line?.55+.52*sin(t*9+a):((fibers?1.08:strand?.8:speck?.94:.6)*(.49+.52*pow(.5+.5*cos(6*v+3*t),2)));
    }
    return data;
  }
  if (typeof window==='undefined') { module.exports=build; return; }
  const canvas=document.querySelector('#field');
  if (!canvas) return;
  const gl=canvas.getContext('webgl',{alpha:true,antialias:false,preserveDrawingBuffer:false,premultipliedAlpha:true,depth:false});
  const hero=document.querySelector('.hero'), art=document.querySelector('.art');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const modes=Array.from(document.querySelectorAll('.form-choice'));
  const toggle=document.querySelector('#motion');
  const dialogs=Array.from(document.querySelectorAll('dialog'));
  const MORPH_MS=1360, HOLD_MS=2600, FIRST_HOLD_MS=3000;
  let cycleTimer=0, firstHold=true, keyboardFocus=false;
  let current=0, weights=[1,0,0], start=weights.slice(), change=0, transition=1;
  let paused=reduce.matches, frame=0, time=0, then=0, visible=true, dirty=true;
  let angleX=.32, angleY=-.22, targetX=angleX, targetY=angleY, pointer=null, pointerX=0, pointerY=0, dragging=false;
  let paint;
  const clamp=(n,lo,hi)=>max(lo,min(hi,n));
  const inView=()=>visible&&!document.hidden&&!dialogs.some(dialog=>dialog.open);
  const canCycle=()=>inView()&&!paused&&!reduce.matches&&!dragging&&!keyboardFocus;

  // One timer also serves the static posters, which don't have a render loop.
  function scheduleCycle(){
    clearTimeout(cycleTimer);
    if(!canCycle()||modes.length<2)return;
    const settle=paint?(1-transition)*MORPH_MS:0;
    cycleTimer=setTimeout(()=>{
      if(canCycle())selectShape((current+1)%modes.length);
    },settle+(firstHold?FIRST_HOLD_MS:HOLD_MS));
  }
  function selectShape(i){
    firstHold=false;
    if(i!==current||(paused&&transition<1)){
      start=weights.slice();
      current=i;
      change=performance.now();
      transition=paused||reduce.matches||!paint?1:0;
      targetX=.32;targetY=-.22;
      art.setAttribute('data-shape',String(i));
      modes.forEach((el,j)=>el.setAttribute('aria-pressed',String(j===i)));
      request();
    }
    scheduleCycle();
  }
  function setup(){
    const vertex=`
      attribute vec3 knot, doubleHelix, vortex, properties;
      uniform vec3 weights;
      uniform vec2 angle, scale;
      uniform float time, pixel, burst, energy;
      varying vec4 color;
      mat2 rot(float a) {return mat2(cos(a),sin(a),-sin(a),cos(a));}
      void main(){
        float t=properties.x, s=properties.y, group=properties.z;
        bool dust=group<0.;
        vec3 p=knot*weights.x+doubleHelix*weights.y+vortex*weights.z;
        float wave = sin(t*5.-time*.86+1.5*p.z);
        float ripple = sin(3.*t+time*.74);
        float glow=.5+.5*sin(t*3.0+time*1.2+.6*p.y);
        if(dust) {
          p.xy+=.12*vec2(cos(s*20.+time*.23),sin(s*40.+time*.32));
        } else {
          p *= 1.+.035*wave+.021*ripple + burst*.36*s;
          p.y+=.085*sin(1.4*p.x+time*.74);
          p.z+=.12*ripple;
          p.xz=rot(.10*sin(p.y*.6+time*.62))*p.xz;
          p+=burst*.26*sin(s*632.+p*32.);
        }
        p.yz=rot(angle.x)*p.yz;
        p.xz=rot(angle.y)*p.xz;
        p.xy=rot(.11*sin(time*.29))*p.xy;
        float perspective=10./(10.-p.z*.75);
        gl_Position=vec4(p.xy*scale*perspective,0.,1.);
        float edge = smoothstep(-2.25,2.2,p.z);
        float front=.16+.84*pow(edge,1.55);
        float light=clamp(.16+.61*edge+.22*glow-.13*p.x+.084*p.y+.15*wave,0.,1.);
        vec3 ink=mix(vec3(.04,.63,.38),vec3(.24,.97,.54),smoothstep(.0,.61,light));
        ink=mix(ink,vec3(.86,1.,.33),smoothstep(.47,1.,light));
        float hot=pow(s,18.);
        float size=mix(.82,1.88,s*s)+1.13*hot;
        float alpha=(.12+.92*front)*(.70+s*.65)*group*(.79+.5*glow)*energy;
        if(dust) {
          alpha=(.1+.8*pow(s,4.))*(.55+.45*sin(12.*t+time*.83));
          size*=.92;
          ink=mix(vec3(.18,.75,.35),vec3(.9,1.,.5),s);
        }
        color=vec4(ink+hot*vec3(.03,.03,.16), alpha);
        gl_PointSize=max(1.,size*pixel*perspective);
      }`;
    const fragment=`
      precision mediump float;
      varying vec4 color;
      void main(){
        vec2 pos = gl_PointCoord-.5;
        float a=1.-smoothstep(.20,.50,length(pos));
        gl_FragColor=vec4(color.rgb*color.a*a,color.a*a);
      }`;
    function shader(kind,src){
      const sh=gl.createShader(kind);
      gl.shaderSource(sh,src); gl.compileShader(sh);
      if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh));
      return sh;
    }
    const program=gl.createProgram();
    gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));
    gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const count=innerWidth<700?98000:226000;
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,build(count),gl.STATIC_DRAW);
    ['knot','doubleHelix','vortex','properties'].forEach((n,i)=>{
      const key=gl.getAttribLocation(program,n);
      gl.enableVertexAttribArray(key);
      gl.vertexAttribPointer(key,3,gl.FLOAT,false,48,i*12);
    });
    const uniforms={};
    for(const k of ['time','pixel','angle','scale','weights','burst','energy'])uniforms[k]=gl.getUniformLocation(program,k);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE,gl.ONE);
    gl.clearColor(0,0,0,0);
    paint=function(w,h,dpr){
      const l=Math.min(w,h);
      const extent=l*.132;
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(uniforms.scale,extent*2/w,extent*2/h);
      gl.uniform1f(uniforms.pixel,dpr*clamp(l/810,.60,1.28));
      gl.uniform1f(uniforms.energy,Math.sqrt(226000/count)*(l<540?.90:1));
      gl.uniform1f(uniforms.time,time);
      gl.uniform3fv(uniforms.weights,weights);
      gl.uniform1f(uniforms.burst,sin(transition*PI));
      gl.uniform2f(uniforms.angle,angleX+.16*sin(time*.27),angleY+.27*sin(time*.28));
      gl.drawArrays(gl.POINTS,0,count);
    };
  }
  function useBackup(){
    canvas.hidden=true;
    document.querySelector('.poster').hidden=false;
    art.classList.add('backup');
    art.setAttribute('data-shape',String(current));
    paint=null;
    transition=1;
    scheduleCycle();
  }
  try { if(gl) setup(); else useBackup() } catch(err) {console.warn('Particle renderer',err);useBackup()}
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault(); useBackup()});
  canvas.addEventListener('webglcontextrestored',()=>{
    setup(); canvas.hidden=false; document.querySelector('.poster').hidden=true;
    art.classList.remove('backup'); document.querySelector('.switcher').hidden=false;
    dirty=true;
    refresh();
  });
  let w,h,dpr;
  function draw(now){
    frame=0;
    if(!paint||!inView())return;
    const delta=min(.05,(now-then)/1000);
    if(!paused&&then&&delta<.015&&transition===1&&!dirty){request();return;}
    then=now;
    if (dirty) {
      w=canvas.clientWidth; h=canvas.clientHeight;
      dpr=min(2,Math.max(1,devicePixelRatio));
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
      dirty=false;
    }
    if(!w||!h)return;
    if(!paused){
      time+=delta;
      if(transition<1&&!dragging)transition=clamp((now-change)/MORPH_MS,0,1);
    }
    const progress=transition*transition*(3-2*transition);
    weights=start.map((v,i)=>v*(1-progress)+(i===current?progress:0));
    const follow=paused?(dragging?1:0):1-exp(-delta*5);
    angleX+=(targetX+pointerY-angleX)*follow;
    angleY+=(targetY+pointerX-angleY)*follow;
    paint(w,h,dpr);
    if(!paused||dragging)request();
  }
  function request(){if(!frame&&paint&&inView())frame=requestAnimationFrame(draw)}
  function refresh(){
    // Continue from the last painted frame after a pause or a hidden tab.
    change=performance.now()-transition*MORPH_MS;
    scheduleCycle();
    request();
  }
  new ResizeObserver(()=>{dirty=true;request()}).observe(canvas);
  new IntersectionObserver(([e])=>{visible=e.isIntersecting;refresh()}).observe(hero);
  document.addEventListener('visibilitychange',refresh);
  const dialogObserver=new MutationObserver(refresh);
  dialogs.forEach(el=>{
    dialogObserver.observe(el,{attributes:true,attributeFilter:['open']});
    el.addEventListener('close',refresh);
  });
  function sync(){
    document.documentElement.classList.toggle('paused',paused);
    toggle.setAttribute('aria-label',paused?'Play animation':'Pause animation');
    toggle.title=toggle.getAttribute('aria-label');
    refresh();
  }
  toggle.addEventListener('click',()=>{paused=!paused;sync()});
  reduce.addEventListener('change',e=>{paused=e.matches;if(paused)transition=1;sync()});
  modes.forEach((btn,i)=>{
    btn.addEventListener('click',()=>selectShape(i));
    btn.addEventListener('focus',()=>{keyboardFocus=btn.matches(':focus-visible');scheduleCycle()});
    btn.addEventListener('blur',()=>{keyboardFocus=false;scheduleCycle()});
  });
  art.addEventListener('pointerdown',e=>{
    if(!paint||e.button!==0||e.target.closest('button'))return;
    pointer=[e.clientX,e.clientY,targetX,targetY];
    dragging=true;art.setPointerCapture(e.pointerId);scheduleCycle();
  });
  hero.addEventListener('pointermove',e=>{
    if(pointer){
      const dx=e.clientX-pointer[0],dy=e.clientY-pointer[1];
      targetX=pointer[2]+dy*.008;targetY=pointer[3]+dx*.008;
      request();
    } else if(!paused&&e.pointerType!=='touch'){
      const box=hero.getBoundingClientRect();
      pointerX=(e.clientX/box.width-.5)*.35;
      pointerY=((e.clientY-box.y)/box.height-.5)*.30;
    }
  });
  hero.addEventListener('pointerleave',()=>{pointerX=pointerY=0});
  art.addEventListener('lostpointercapture',()=>{
    pointer=null;dragging=false;
    refresh();
  });
  sync();
})();
