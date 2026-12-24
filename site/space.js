/* Original perspective-projected orbital scene. No dependencies or network. */
(() => {
  'use strict';
  const canvas = document.getElementById('spacefield');
  const context = canvas?.getContext('2d', { alpha: true });
  if (!context) return;
  const root = document.documentElement;
  const mobileQuery = matchMedia('(pointer: coarse), (max-width: 620px)');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const forced = matchMedia('(forced-colors: active)');
  const TAU = Math.PI * 2;
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  let seed = 90421;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const dust = Array.from({length: 112}, (_, i) => ({
    r: .27 + Math.pow(random(), .67) * 1.0, a: random()*TAU,
    tilt: .32 + random()*.76, elevation:(random()-.5)*.40,
    speed: .035 + random()*.105, size: .45 + random()*1.9,
    phase: random()*TAU, bright:.32 + random()*.55,
    arm: i%3,
  }));
  const labels = ['</>', 'const', 'fn()', '{ }', '0x2A', '::', 'async', '[ ]', 'git', '01', 'return', 'λ', 'let', '/* */'];
  const glyphs = labels.map((word,i) => ({ word, a: i*TAU/labels.length + .16,
    r:.78 + (i%4)*.12, tilt:.36 + (i%3)*.25, speed:.055 + (i%3)*.016,
    elevation: (i%2 ? -.24 : .18) + (random()-.5)*.18, size:12+(i%4)*2.1,
    phase: random()*TAU }));
  const planets = [
    {r:.80,a:.65,tilt:.48,speed:.12,elevation:-.12,size:17,ring:true},
    {r:1.05,a:3.55,tilt:.70,speed:-.08,elevation:.10,size:12,ring:false},
    {r:.63,a:5.1,tilt:.72,speed:.16,elevation:.14,size:9,ring:false},
  ];
  let frame=0, width=0, height=0, scale=1, radius=1, focal=1, mobile=false;
  let last=0, time=0, rendered=0, mouseX=0, mouseY=0, targetX=0, targetY=0;
  let centerX=0, centerY=0, cameraYaw=0, cameraPitch=0, scrollPhase=0;
  let running=false;

  function resize() {
    const nextWidth=innerWidth, nextHeight=innerHeight;
    if (!nextWidth || !nextHeight) return;
    mobile=mobileQuery.matches;
    // Keep the backing surface under roughly 3.1 million pixels, including ultrawide displays.
    const budget = mobile ? 600000 : 3100000;
    const dpr = Math.min(Math.sqrt(budget/(nextWidth*nextHeight)), mobile ? 1.0 : 1.5);
    width=nextWidth; height=nextHeight; scale=Math.min(devicePixelRatio || 1,dpr);
    canvas.width=Math.max(1,Math.round(width*scale)); canvas.height=Math.max(1,Math.round(height*scale));
    context.setTransform(scale,0,0,scale,0,0);
    radius=Math.min(width*.56,height*.69);
    focal=radius*2.7;
    if (running) draw(time);
  }
  function enabled() {
    return root.dataset.fx==='on' && !reduce.matches && !forced.matches && !document.hidden;
  }
  function stop() {
    if (frame) cancelAnimationFrame(frame);
    frame=0; running=false; last=0;
    canvas.dataset.running='false';
    context.clearRect(0,0,width,height);
  }
  function sync() {
    if (!enabled()) { stop(); return; }
    if (running) return;
    running=true; canvas.dataset.running='true'; last=0;
    resize();
    frame=requestAnimationFrame(loop);
  }
  function loop(ts) {
    frame=0;
    if (!running || !enabled()) { stop(); return; }
    const interval=1000/(mobile?28:45);
    if (!last || ts-last>=interval-.5) {
      const dt=last?Math.min((ts-last)/1000,.08):.016;
      time+=dt; last=ts;
      draw(time);
      if (++rendered%16===0) canvas.dataset.frames=String(rendered);
    }
    frame=requestAnimationFrame(loop);
  }
  function orbit(item,t,extra=0) {
    const a=item.a+t*item.speed+extra;
    const r=item.r*radius;
    return [Math.cos(a)*r,Math.sin(a)*r*Math.sin(item.tilt)+(item.elevation||0)*radius,Math.sin(a)*r*Math.cos(item.tilt)];
  }
  function project(x,y,z) {
    const cy=Math.cos(cameraYaw), sy=Math.sin(cameraYaw), cp=Math.cos(cameraPitch), sp=Math.sin(cameraPitch);
    const xx=x*cy+z*sy, zz=z*cy-x*sy;
    const yy=y*cp-zz*sp, depth=zz*cp+y*sp;
    const perspective=focal/(focal+depth);
    return [centerX+xx*perspective,centerY+yy*perspective,perspective,depth];
  }
  function guard(x,y) {
    // Avoid high-contrast decoration across the central reading area.
    const dist=Math.hypot((x-width*.5)/(width*.24+10),(y-height*.48)/(height*.35+10));
    return clamp((dist-.26)*.85,.14,1);
  }
  function visible(x,y,margin=30) { return x>-margin && x<width+margin && y>-margin && y<height+margin; }
  function drawOrbit(r,tilt,phase,t,alpha) {
    context.beginPath(); const steps=mobile?42:66;
    for(let j=0;j<=steps;j++) {
      const a=j/steps*TAU+phase+t*.018;
      const p=project(Math.cos(a)*r*radius,Math.sin(a)*r*radius*Math.sin(tilt),Math.sin(a)*r*radius*Math.cos(tilt));
      if(j===0)context.moveTo(p[0],p[1]);else context.lineTo(p[0],p[1]);
    }
    context.strokeStyle=`rgba(255,255,255,${alpha})`;context.lineWidth=.8;context.stroke();
  }
  function draw(t) {
    if (!width || !height) return;
    context.clearRect(0,0,width,height);
    mouseX+=(targetX-mouseX)*.046; mouseY+=(targetY-mouseY)*.046;
    scrollPhase+=(Math.min(scrollY/Math.max(1,height),7)-scrollPhase)*.045;
    centerX=width*.5+mouseX*16; centerY=height*(.49+Math.sin(scrollPhase*.7)*.06)+mouseY*10;
    cameraYaw=.16*Math.sin(t*.18)+mouseX*.14+scrollPhase*.09;
    cameraPitch=.18*Math.sin(t*.12)+mouseY*.10;
    // Three gently precessing rings, then depth-sorted points, glyphs and planets.
    drawOrbit(.89,.34,.7,t,mobile?.075:.11);
    drawOrbit(1.13,.57,1.1,t,mobile?.05:.08);
    if(!mobile) drawOrbit(.72,.80,3.1,t,.064);
    const n=mobile?47:dust.length;
    const scene=[];
    for(let i=0;i<n;i++) {
      const d=dust[i];
      const extra=d.arm*2.094+d.r*.56*Math.sin(t*.15);
      const p=project(...orbit(d,t,extra));
      if(visible(p[0],p[1]))scene.push({kind:0,p,d});
    }
    const labelCount=mobile?5:glyphs.length;
    for(let i=0;i<labelCount;i++) {
      const g=glyphs[i], p=project(...orbit(g,t));
      if(visible(p[0],p[1],70))scene.push({kind:1,p,d:g});
    }
    const planetCount=mobile?2:planets.length;
    for(let i=0;i<planetCount;i++) {
      const d=planets[i],p=project(...orbit(d,t));
      if(visible(p[0],p[1],40))scene.push({kind:2,p,d});
    }
    scene.sort((a,b)=>b.p[3]-a.p[3]);
    for(const item of scene) {
      const [x,y,depth]=item.p,d=item.d,interest=guard(x,y);
      if(item.kind===0) {
        const twinkle=.82+.18*Math.sin(t*.8+d.phase);
        const opacity=clamp(d.bright*depth*interest*twinkle,.02,.84);
        const size=clamp(d.size*depth,.5,3.1);
        context.fillStyle=`rgba(255,255,255,${opacity*.16})`;
        context.beginPath();context.arc(x,y,size*2.3,0,TAU);context.fill();
        context.fillStyle=`rgba(255,255,255,${opacity})`;
        context.beginPath();context.arc(x,y,size*.63,0,TAU);context.fill();
      } else if(item.kind===1) {
        const opacity=clamp(.53*depth*interest,.06,.61);
        if(interest<.30)continue;
        context.save();context.translate(x,y);context.rotate(.18*Math.sin(t*.38+d.phase));
        context.font=`${Math.round(clamp(d.size*depth,10,23))}px ui-monospace,Consolas,monospace`;
        context.textAlign='center';context.textBaseline='middle';
        context.fillStyle=`rgba(255,255,255,${opacity*.20})`;context.fillText(d.word,-9,5);
        context.fillStyle=`rgba(255,255,255,${opacity})`;context.fillText(d.word,0,0);context.restore();
      } else {
        const s=clamp(d.size*depth,6,25), opacity=interest*.66;
        if(interest<.26)continue;
        const gradient=context.createRadialGradient(x-s*.34,y-s*.43,s*.04,x,y,s);
        gradient.addColorStop(0,`rgba(238,238,238,${opacity})`);gradient.addColorStop(.27,`rgba(104,104,104,${opacity})`);gradient.addColorStop(.75,`rgba(18,18,18,${opacity})`);gradient.addColorStop(1,`rgba(178,178,178,${opacity*.75})`);
        context.fillStyle=gradient;context.beginPath();context.arc(x,y,s,0,TAU);context.fill();
        context.strokeStyle=`rgba(255,255,255,${opacity*.53})`;context.lineWidth=.8;context.stroke();
        if(d.ring){context.beginPath();context.ellipse(x,y,s*1.65,s*.42,-.4,0,TAU);context.strokeStyle=`rgba(255,255,255,${opacity*.75})`;context.stroke();}
      }
    }
    // A few slow, shallow light trails, with no flashing or hard strobing.
    const phase=(t*.19)%1;
    if(phase<.42) {
      const x=width*(.87-phase*.31), y=height*(.13+phase*.26), opacity=Math.sin(phase/.42*Math.PI)*.36;
      if(mobile===false){const trail=context.createLinearGradient(x+68,y-31,x,y);trail.addColorStop(0,'rgba(255,255,255,0)');trail.addColorStop(1,`rgba(255,255,255,${opacity})`);context.strokeStyle=trail;context.lineWidth=1.15;context.beginPath();context.moveTo(x+68,y-31);context.lineTo(x,y);context.stroke();}
    }
  }
  addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&!mobile){targetX=clamp((e.clientX/Math.max(1,width)-.5)*2,-1,1);targetY=clamp((e.clientY/Math.max(1,height)-.5)*2,-1,1);}}, {passive:true});
  addEventListener('pointerleave',()=>{targetX=targetY=0;},{passive:true});
  addEventListener('resize',()=>{if(running)resize();},{passive:true});
  addEventListener('shikami:fx-change',sync);
  document.addEventListener('visibilitychange',sync);
  reduce.addEventListener('change',sync);forced.addEventListener('change',sync);mobileQuery.addEventListener('change',()=>{if(running)resize();});
  addEventListener('pagehide',stop);addEventListener('pageshow',sync);
  sync();
})();
