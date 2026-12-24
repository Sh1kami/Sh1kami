/* Original black/white reference-inspired data surfaces and HUD traces.
   No celestial objects, imported media, audio, network calls or shader dependencies. */
(() => {
  'use strict';
  const canvas=document.getElementById('spacefield');
  const ctx=canvas?.getContext('2d',{alpha:true});
  if(!ctx||typeof Path2D!=='function')return;
  const root=document.documentElement;
  const mobileQuery=matchMedia('(pointer: coarse), (max-width: 620px)');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const forced=matchMedia('(forced-colors: active)');
  const trace=document.getElementById('portrait-trace');
  const core=document.getElementById('hud-core');
  const traceCtx=trace?.getContext('2d',{alpha:true});
  const coreCtx=core?.getContext('2d',{alpha:true});
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const TAU=Math.PI*2;
  const digits='0187018701870187';
  let width=0,height=0,scale=1,mobile=false,frame=0,previous=0,time=0,rendered=0,running=false;
  let mouseX=0,mouseY=0,targetX=0,targetY=0,scrollPhase=0,lastSmall=-10;
  let traceSize=0,coreW=0,coreH=0,traceSamples=null;
  const glyphCols=36,glyphRows=36;
  const dotsAlpha=[.055,.105,.18,.29,.42,.57,.74];
  // Auto quality is decided by sustained measured animation/draw cost, not hardware names or UA.
  const profiles=[
    {name:'auto',fps:30,mobileFps:24,budget:2000000,mobileBudget:570000,cols:91,rows:46,mCols:40,mRows:25,foldCols:37,foldRows:39,mFoldCols:21,mFoldRows:23,textCols:5,smallInterval:.14},
    {name:'lite',fps:22,mobileFps:20,budget:900000,mobileBudget:420000,cols:69,rows:37,mCols:35,mRows:23,foldCols:29,foldRows:31,mFoldCols:18,mFoldRows:20,textCols:5,smallInterval:.25},
    {name:'minimal',fps:16,mobileFps:15,budget:450000,mobileBudget:280000,cols:48,rows:28,mCols:29,mRows:20,foldCols:21,foldRows:24,mFoldCols:14,mFoldRows:17,textCols:3,smallInterval:.52},
    {name:'static',fps:0,mobileFps:0,budget:450000,mobileBudget:280000,cols:60,rows:32,mCols:33,mRows:22,foldCols:25,foldRows:27,mFoldCols:16,mFoldRows:19,textCols:3,smallInterval:Infinity}
  ];
  let tier=0;
  const profile=()=>profiles[tier];
  let rafAverage=16.7,drawAverage=0,stressMs=0,lastRaf=0,monitorStart=0;
  const trigCache=new Map(),glyphCache=new Map();
  const glyphOrder='0187';
  root.dataset.fxQuality=profile().name;
  function announceQuality(){root.dataset.fxQuality=profile().name;canvas.dataset.quality=profile().name;dispatchEvent(new CustomEvent('shikami:quality-change',{detail:{quality:profile().name}}));}
  // A glyph atlas per font size avoids re-laying out these repeating digits hundreds of times each frame.
  function glyphAtlas(px){
    px=Math.max(5,Math.round(px));if(glyphCache.has(px))return glyphCache.get(px);
    const cell=Math.ceil(px*1.36),dpr=2,atlas=document.createElement('canvas');atlas.width=cell*dpr*glyphOrder.length;atlas.height=cell*dpr;const c=atlas.getContext('2d');c.scale(dpr,dpr);c.font=`${px}px ui-monospace,Consolas,monospace`;c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff';for(let i=0;i<glyphOrder.length;i++)c.fillText(glyphOrder[i],(i+.5)*cell,cell/2);const value={atlas,cell,dpr};glyphCache.set(px,value);return value;
  }
  function digit(c,atlas,char,x,y,alpha){const i=glyphOrder.indexOf(char);if(i<0)return;c.globalAlpha=alpha;c.drawImage(atlas.atlas,i*atlas.cell*atlas.dpr,0,atlas.cell*atlas.dpr,atlas.cell*atlas.dpr,x-atlas.cell/2,y-atlas.cell/2,atlas.cell,atlas.cell);}
  function trigColumns(count,frequencies,range=1){const key=`${count}|${range}|${frequencies.join(',')}`;if(trigCache.has(key))return trigCache.get(key);const result=[];for(let i=0;i<count;i++){const u=(i/(count-1)-.5)*range,values=[u];for(const f of frequencies){values.push(Math.sin(u*f),Math.cos(u*f));}result.push(values);}trigCache.set(key,result);return result;}
  function sinSum(s,c,ss,cc){return s*cc+c*ss;}
  function cosSum(s,c,ss,cc){return c*cc-s*ss;}
  function freeze(){if(frame)cancelAnimationFrame(frame);frame=0;running=false;lastRaf=0;canvas.dataset.running='false';canvas.dataset.frozen='true';}
  function lowerQuality(ts){if(tier>=profiles.length-1)return;tier++;stressMs=0;rafAverage=16.7;drawAverage=0;monitorStart=ts;announceQuality();resize(false);draw(time);if(profile().fps===0){drawTrace(time);drawCore(time);freeze();}}


  function enabled(){return root.dataset.fx==='on'&&!reduced.matches&&!forced.matches&&!document.hidden;}
  function resizeSmall(){
    for(const [el,context] of [[trace,traceCtx],[core,coreCtx]]){
      if(!el||!context)continue;
      const rect=el.getBoundingClientRect();if(rect.width<10||rect.height<10)continue;
      const dpr=Math.min(devicePixelRatio||1,1.45);
      el.width=Math.round(rect.width*dpr);el.height=Math.round(rect.height*dpr);context.setTransform(dpr,0,0,dpr,0,0);
      if(el===trace)traceSize=rect.width;else{coreW=rect.width;coreH=rect.height;}
    }
  }
  function readPortrait(){
    const image=document.querySelector('.avatar');if(!image||!image.complete||!image.naturalWidth)return;
    // Sample only the already-authorized on-page image; no source image is edited or exported.
    try{
      const temp=document.createElement('canvas');temp.width=glyphCols;temp.height=glyphRows;
      const c=temp.getContext('2d',{willReadFrequently:true});if(!c)return;
      const side=Math.min(image.naturalWidth,image.naturalHeight);
      c.drawImage(image,(image.naturalWidth-side)/2,(image.naturalHeight-side)/2,side,side,0,0,glyphCols,glyphRows);
      const pixels=c.getImageData(0,0,glyphCols,glyphRows).data;const shades=new Float32Array(glyphCols*glyphRows);traceSamples=new Float32Array(shades.length);
      for(let i=0;i<shades.length;i++)shades[i]=1-(pixels[i*4]*.2126+pixels[i*4+1]*.7152+pixels[i*4+2]*.0722)/255;
      // Infer light-on-dark or dark-on-light artwork from border luminance, preserving actual manga linework.
      let border=0,borderCount=0;for(let i=0;i<shades.length;i++){const x=i%glyphCols,y=Math.floor(i/glyphCols);if(x===0||y===0||x===glyphCols-1||y===glyphRows-1){border+=shades[i];borderCount++;}}
      const darkBackground=border/Math.max(borderCount,1)>.5;
      for(let row=0;row<glyphRows;row++)for(let col=0;col<glyphCols;col++){const i=row*glyphCols+col,v=shades[i];let edge=0;if(col>0)edge=Math.max(edge,Math.abs(v-shades[i-1]));if(col<glyphCols-1)edge=Math.max(edge,Math.abs(v-shades[i+1]));if(row>0)edge=Math.max(edge,Math.abs(v-shades[i-glyphCols]));if(row<glyphRows-1)edge=Math.max(edge,Math.abs(v-shades[i+glyphCols]));const ink=darkBackground?1-v:v;traceSamples[i]=clamp(ink*1.18+edge*.50-.025,0,1);}
    }catch{traceSamples=null;}
  }
  function resize(redraw=true){
    if(!innerWidth||!innerHeight)return;
    width=innerWidth;height=innerHeight;mobile=mobileQuery.matches;
    const budget=mobile?profile().mobileBudget:profile().budget;
    const cap=Math.min(Math.sqrt(budget/(width*height)),mobile?1:1.5);
    scale=Math.min(devicePixelRatio||1,cap);canvas.width=Math.max(1,Math.round(width*scale));canvas.height=Math.max(1,Math.round(height*scale));
    ctx.setTransform(scale,0,0,scale,0,0);resizeSmall();canvas.dataset.pixels=String(canvas.width*canvas.height);if(running&&redraw)draw(time);
  }
  function stop(){
    if(frame)cancelAnimationFrame(frame);frame=0;previous=0;lastRaf=0;running=false;canvas.dataset.running='false';canvas.dataset.frozen='false';
    ctx.clearRect(0,0,width,height);traceCtx?.clearRect(0,0,traceSize,traceSize);coreCtx?.clearRect(0,0,coreW,coreH);
  }
  function sync(){
    if(!enabled()){stop();return;}
    if(running)return;
    if(profile().fps===0){announceQuality();resize(false);readPortrait();draw(time);drawTrace(time);drawCore(time);freeze();return;}
    running=true;canvas.dataset.running='true';canvas.dataset.frozen='false';previous=0;lastRaf=0;monitorStart=0;stressMs=0;rafAverage=16.7;drawAverage=0;announceQuality();resize();readPortrait();frame=requestAnimationFrame(loop);
  }
  function loop(ts){
    frame=0;if(!running||!enabled()){stop();return;}
    if(!monitorStart)monitorStart=ts;
    if(lastRaf){const delta=clamp(ts-lastRaf,5,120);rafAverage+=(delta-rafAverage)*.085;}
    lastRaf=ts;
    const step=1000/(mobile?profile().mobileFps:profile().fps);
    if(!previous||ts-previous>=step-.5){
      const elapsed=previous?Math.min(ts-previous,400):16;time+=Math.min(elapsed/1000,.085);previous=ts;
      const started=performance.now();draw(time);drawAverage+=(performance.now()-started-drawAverage)*.15;
      if(++rendered%12===0){canvas.dataset.frames=String(rendered);canvas.dataset.rafMs=rafAverage.toFixed(2);canvas.dataset.drawMs=drawAverage.toFixed(2);}
      if(ts-monitorStart>1300 && tier<profiles.length-1){
        const poor=rafAverage>(tier===0?25:37)||drawAverage>(tier===0?12:17);
        stressMs=poor?stressMs+elapsed:Math.max(0,stressMs-elapsed*1.65);
        if(stressMs>1450)lowerQuality(ts);
      }
    }
    if(running)frame=requestAnimationFrame(loop);
  }
  function guard(x,y){
    // Quiet reading area. The outer surfaces carry the effect, not the headline or face.
    const xn=(x-width*.5)/(width*.255+1),yn=(y-height*.47)/(height*.39+1);
    return clamp(.20+(xn*xn+yn*yn)*.53,.20,1);
  }
  function point(buckets,x,y,size,brightness){
    if(x<-4||x>width+4||y<-4||y>height+4)return;
    const value=clamp(brightness*guard(x,y),0,1);if(value<.04)return;
    const bucket=Math.min(buckets.length-1,Math.floor(value*buckets.length));
    if(size<.4)return;
    buckets[bucket].rect(x-size*.5,y-size*.5,size,size);
  }
  function terrain(t,buckets){
    // Perspective sheet. Near rows spread and far rows compress; animated heights form traveling ridges.
    const quality=profile(),cols=mobile?quality.mCols:quality.cols,rows=mobile?quality.mRows:quality.rows;
    const columns=trigColumns(cols,[13.6,29.3,7.8,11.7]);
    const horizon=height*(.19+Math.sin(scrollPhase*.46)*.055);
    const focal=height*1.06;
    for(let j=0;j<rows;j++){
      const depth=j/(rows-1),z=depth*height*2.30,pr=focal/(focal+z);
      const frontFade=clamp((1-depth)*.91+.34,.34,1);
      const aPhase=depth*11.2-t*.72,bPhase=-depth*17.1+t*.48,cPhase=depth*6.9-t*.36,rPhase=depth*13.6-t*.79;
      const sa=Math.sin(aPhase),ca=Math.cos(aPhase),sb=Math.sin(bPhase),cb=Math.cos(bPhase),sc=Math.sin(cPhase),cc=Math.cos(cPhase),sr=Math.sin(rPhase),cr=Math.cos(rPhase);
      const xshift=Math.sin(depth*3+t*.31)*15*pr;
      for(let i=0;i<cols;i++){
        const col=columns[i],u=col[0];
        const a=sinSum(col[1],col[2],sa,ca),b=sinSum(col[3],col[4],sb,cb),c=cosSum(col[5],col[6],sc,cc);
        const ridge=.5+.5*sinSum(col[7],col[8],sr,cr);
        const displacement=(a*.50+b*.23+c*.27)*height*(mobile?.14:.17);
        const x=width*.5+mouseX*14+u*width*1.55*pr+xshift;
        const y=horizon+(height*.94+displacement)*pr+mouseY*9;
        const light=(.22+.71*ridge*ridge+.12*Math.abs(b))*frontFade;
        point(buckets,x,y,clamp(2.15*pr,.64,2.12),light*.98);
      }
    }
  }
  function foldedSurface(t,buckets,side){
    // A continuously deforming open membrane, neither a sphere nor an orbital ring.
    const quality=profile(),cols=mobile?quality.mFoldCols:quality.foldCols,rows=mobile?quality.mFoldRows:quality.foldRows;
    const columns=trigColumns(cols,[4.0,6.5,4.7],2);
    const baseX=width*(side<0?.21:.79),baseY=height*.41;
    for(let j=0;j<rows;j++){
      const v=j/(rows-1)*2-1;
      const phA=v*4.6+t*.58+side*.7,phB=-v*3.2-t*.36,phC=v*7.1+t*.52;
      const sa=Math.sin(phA),ca=Math.cos(phA),sb=Math.sin(phB),cb=Math.cos(phB),sc=Math.sin(phC),cc=Math.cos(phC);
      const zshift=Math.sin(v*3+t*.22)*.19,taper=.72+.23*Math.cos(v*2.9+side*.35),vFade=clamp((1-Math.abs(v))*1.8,0,1);
      for(let i=0;i<cols;i++){
        const col=columns[i],u=col[0],warp=sinSum(col[1],col[2],sa,ca);
        const fold=sinSum(col[3],col[4],sb,cb)+.43*cosSum(col[5],col[6],sc,cc);
        const z=fold*.24+zshift;
        const perspective=1/(1.30+z);
        const x=baseX+(u*width*.19*taper+warp*width*.047+mouseX*23)*perspective;
        const y=baseY+(v*height*.36+fold*height*.055+mouseY*17)*perspective;
        const fade=vFade*clamp((1-Math.abs(u))*2.1,0,1);
        const crest=Math.max(0,.5+.5*cosSum(col[3],col[4],sb,cb)),ridge=crest*crest*crest;
        point(buckets,x,y,clamp(1.86*perspective,.65,2.32),(.24+.91*ridge)*fade*(mobile?.63:.97));
      }
    }
  }
  function textField(t){
    // Sparse moving characters, aligned as fragments of a diagnostic matrix rather than floating planets.
    const count=mobile?Math.min(3,profile().textCols):profile().textCols;const atlas=glyphAtlas(mobile?9:11);
    ctx.font=`${mobile?9:11}px ui-monospace,Consolas,monospace`;
    ctx.textBaseline='middle';ctx.textAlign='left';
    for(let side of [-1,1]){
      for(let c=0;c<count;c++){
        const x=width*(side<0?.055+.026*c:.79+.025*c)+Math.sin(t*.20+c)*5;
        const rows=mobile?7:12;
        for(let row=0;row<rows;row++){
          const y=height*.13+((row*17+t*(2.6+c*.17)+c*10)%(rows*17));
          const wave=.5+.5*Math.sin(row*.62-c*.6-t*.7),a=(.038+.19*Math.pow(wave,5))*guard(x,y);
          digit(ctx,atlas,digits[(c*3+row*5+Math.floor(t*.9))%digits.length],x,y,a);
        }
      }
    }
    ctx.globalAlpha=1;
    if(!mobile&&tier<2){
      const words=['fn()','::','{ }','0x01','return','[ ]'];
      for(let i=0;i<words.length;i++){
        const side=i%2?1:-1,baseX=width*(side<0?.10:.82),y=height*(.38+.073*(i%3))+Math.sin(t*.37+i)*27;
        const x=baseX+Math.sin(t*.31+i*1.7)*55;ctx.fillStyle=`rgba(255,255,255,${.28*guard(x,y)})`;ctx.font='13px ui-monospace,Consolas,monospace';ctx.fillText(words[i],x,y);
      }
    }
  }
  function drawTrace(t){
    if(!traceCtx||!traceSize||!traceSamples)return;
    const c=traceCtx,w=traceSize,h=traceSize,dx=w/glyphCols,dy=h/glyphRows;
    c.clearRect(0,0,w,h);const atlas=glyphAtlas(Math.max(5,Math.floor(dx*.85)));
    const phase=(t*.14+.53)%1,scan=phase*(w+30)-15;
    for(let row=0;row<glyphRows;row++)for(let col=0;col<glyphCols;col++){
      const x=(col+.5)*dx,y=(row+.5)*dy,ox=(col+.5)/glyphCols-.5,oy=(row+.5)/glyphRows-.5;
      if(ox*ox+oy*oy>.249)continue;
      const dark=traceSamples[row*glyphCols+col];
      // Preserve the original portrait linework as glyph density, respecting its light/dark polarity.
      const alpha=clamp(.065+Math.pow(dark,.85)*.86,.065,.91);
      const shimmer=.70+.30*Math.sin(row*.42+col*.36-t*.65);
      c.fillStyle=`rgba(255,255,255,${alpha*(.80+.20*shimmer)})`;
      if(x<scan)digit(c,atlas,digits[(row*11+col*7+Math.floor(t*.58))%digits.length],x,y,alpha*(.80+.20*shimmer));
      else{c.globalAlpha=1;const size=.70+Math.pow(dark,.65)*2.1;c.fillRect(x-size/2,y-size/2,size,size);}
    }
    c.globalAlpha=1;
    if(scan>0&&scan<w){const g=c.createLinearGradient(scan-12,0,scan+6,0);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.72,'rgba(255,255,255,.10)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(scan-12,0,18,h);c.fillStyle='#ffffff78';c.fillRect(scan,5,.65,h-10);}
  }
  function drawCore(t){
    if(!coreCtx||!coreW||!coreH)return;
    const c=coreCtx,w=coreW,h=coreH,nx=27,ny=26,dx=w/nx,dy=h/ny;
    c.clearRect(0,0,w,h);const atlas=glyphAtlas(Math.max(5,Math.floor(Math.min(dx,dy)*.84)));
    const turn=t*.22,cs=Math.cos(turn),sn=Math.sin(turn),morph=.5+.5*Math.sin(t*.58);
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
      const u=(i+.5)/nx*2-1,v=(j+.5)/ny*2-1,x=u*cs-v*sn,y=u*sn+v*cs,r=Math.hypot(x,y),angle=Math.atan2(y,x);
      const boundary=.69+.13*Math.sin(angle*4+t*.48)*(morph)+.055*Math.cos(angle*3-t*.28);
      const interior=r<boundary;
      const vein=Math.abs(Math.sin(x*16+y*6+t*.55)),rim=clamp(1-Math.abs(r-boundary)*9,0,1);
      const alpha=interior?clamp(.15+vein*.36+rim*.31,.10,.83):rim*.18;
      if(alpha<.055)continue;
      digit(c,atlas,digits[(i*7+j*3+Math.floor(t*.85))%digits.length],(i+.5)*dx,(j+.5)*dy,alpha);
    }
    c.globalAlpha=1;
  }
  function draw(t){
    if(!width||!height)return;
    ctx.clearRect(0,0,width,height);mouseX+=(targetX-mouseX)*.045;mouseY+=(targetY-mouseY)*.045;scrollPhase+=(Math.min(scrollY/Math.max(1,height),8)-scrollPhase)*.047;
    const buckets=dotsAlpha.map(()=>new Path2D());
    terrain(t,buckets);foldedSurface(t,buckets,-1);foldedSurface(t,buckets,1);
    buckets.forEach((path,i)=>{ctx.fillStyle=`rgba(255,255,255,${dotsAlpha[i]})`;ctx.fill(path);});
    textField(t);
    if(!mobile&&!root.classList.contains('hero-away')&&t-lastSmall>profile().smallInterval){lastSmall=t;drawTrace(t);drawCore(t);}
  }
  const portraitImage=document.querySelector('.avatar');portraitImage?.addEventListener('load',readPortrait,{once:true});
  addEventListener('pointermove',event=>{if(event.pointerType==='mouse'&&!mobile){targetX=clamp((event.clientX/Math.max(1,width)-.5)*2,-1,1);targetY=clamp((event.clientY/Math.max(1,height)-.5)*2,-1,1);}},{passive:true});
  addEventListener('pointerleave',()=>{targetX=targetY=0;},{passive:true});
  addEventListener('resize',()=>{if(running)resize();else if(enabled()&&profile().fps===0){resize(false);draw(time);drawTrace(time);drawCore(time);}},{passive:true});
  addEventListener('shikami:fx-change',sync);document.addEventListener('visibilitychange',sync);reduced.addEventListener('change',sync);forced.addEventListener('change',sync);mobileQuery.addEventListener('change',()=>{if(running)resize();else if(enabled()&&profile().fps===0){resize(false);draw(time);drawTrace(time);drawCore(time);}});
  addEventListener('pagehide',stop);addEventListener('pageshow',sync);sync();
})();
