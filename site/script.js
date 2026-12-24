/* Progressive enhancement: the static projects and links remain available without JavaScript. */
export function mountPortfolioInteractions(){
  'use strict';
  const lifecycle=new AbortController();
  const observers=new Set();
  const listen=(target,type,callback,options={})=>target.addEventListener(type,callback,{...options,signal:lifecycle.signal});
  const observe=(callback,options)=>{
    const observer=new IntersectionObserver(callback,options);
    observers.add(observer);return observer;
  };
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine) and (min-width: 621px)');
  const forced = matchMedia('(forced-colors: active)');
  const hero = document.querySelector('.hero');
  const progress = document.querySelector('.reading-progress span');
  const navLinks = [...document.querySelectorAll('.nav-links a')];
  const sections = ['home', 'projects', 'interests', 'about', 'contact'].map(id => document.getElementById(id));
  const reveals = [...document.querySelectorAll('.reveal')];
  const fxButton = document.querySelector('.fx-toggle');
  const fxPreferenceKey = 'shikami-fx-v2';
  let preferredFx = true;
  try { preferredFx = localStorage.getItem(fxPreferenceKey) !== 'off'; } catch { /* Private sessions can block storage. */ }
  const effectsEnabled = () => preferredFx && !reduce.matches && !forced.matches;
  let scrollFrame = 0;
  let pointerFrame = 0;
  let heroBottom = 0;
  let pointerX = 0, pointerY = 0, targetX = 0, targetY = 0;
  let revealObserver;
  let carouselApi;

  function resetMotion() {
    if(revealObserver){revealObserver.disconnect();observers.delete(revealObserver);revealObserver=undefined;}
    root.classList.remove('motion-ready');
    reveals.forEach(el => el.classList.remove('is-pending'));
    targetX = targetY = pointerX = pointerY = 0;
    root.style.setProperty('--mx', '0');
    root.style.setProperty('--my', '0');
    root.style.setProperty('--hero-scroll', '0');
    document.querySelectorAll('[data-tilt]').forEach(card => {
      card.style.removeProperty('--rx'); card.style.removeProperty('--ry');
    });
    if (pointerFrame) cancelAnimationFrame(pointerFrame);
    pointerFrame = 0;
  }

  function initReveal() {
    if (!effectsEnabled() || !('IntersectionObserver' in window)) return;
    revealObserver = observe(entries => {
      for (const { target, isIntersecting } of entries) {
        if (isIntersecting) {
          target.classList.remove('is-pending');
          revealObserver.unobserve(target);
        }
      }
    }, { threshold: 0.05, rootMargin: '0px 0px 32px 0px' });
    // Batch all layout reads before any reveal-style mutations.
    const pending=reveals.filter(el=>el.getBoundingClientRect().top>innerHeight+15);
    root.classList.add('motion-ready');
    for(const el of pending){el.classList.add('is-pending');revealObserver.observe(el);}
  }

  function measure() { heroBottom = hero.getBoundingClientRect().bottom + scrollY; }
  function onScrollFrame() {
    scrollFrame = 0;
    const y = Math.max(0, scrollY);
    const total = Math.max(1, root.scrollHeight - innerHeight);
    progress?.style.setProperty('--progress', Math.min(1, y / total).toFixed(4));
    root.style.setProperty('--hero-scroll', effectsEnabled() && fine.matches ? String(Math.min(heroBottom, y)) : '0');
    let current = 'home';
    const marker = Math.min(180, innerHeight * .29);
    for (const section of sections) if (section.getBoundingClientRect().top <= marker) current = section.id;
    if (y >= total - 3) current = 'contact';
    navLinks.forEach(link => {
      if (link.hash === `#${current}`) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  function scheduleScroll() {
    if (!scrollFrame) scrollFrame = requestAnimationFrame(onScrollFrame);
  }
  function pointerTick() {
    pointerFrame = 0;
    pointerX += (targetX - pointerX) * .10;
    pointerY += (targetY - pointerY) * .10;
    root.style.setProperty('--mx', pointerX.toFixed(3));
    root.style.setProperty('--my', pointerY.toFixed(3));
    if (Math.abs(targetX - pointerX) + Math.abs(targetY - pointerY) > .009) pointerFrame = requestAnimationFrame(pointerTick);
  }
  function pointerUpdate(event) {
    if (!effectsEnabled() || !fine.matches || event.pointerType !== 'mouse') return;
    targetX = Math.max(-1, Math.min(1, (event.clientX / innerWidth - .5) * 2));
    targetY = Math.max(-1, Math.min(1, (event.clientY / innerHeight - .5) * 2));
    if (!pointerFrame) pointerFrame = requestAnimationFrame(pointerTick);
  }
  function resetPointer() {
    targetX = targetY = 0;
    if (fine.matches && effectsEnabled() && !pointerFrame) pointerFrame = requestAnimationFrame(pointerTick);
  }
  function updateFxLabel() {
    const active=effectsEnabled(), quality=root.dataset.fxQuality||'auto';
    const qualityLabels={auto:'автоматическое качество',lite:'облегчённое качество',minimal:'минимальное качество',static:'статичный фон'};
    fxButton.hidden=false;fxButton.disabled=reduce.matches||forced.matches;fxButton.setAttribute('aria-pressed',String(active));
    const label=fxButton.disabled?'Визуальные эффекты отключены системной настройкой доступности':active?`Визуальные эффекты: ${qualityLabels[quality]||qualityLabels.auto}. Выключить`:'Визуальные эффекты выключены. Включить';
    fxButton.setAttribute('aria-label',label);fxButton.title=label;
    const text=fxButton.querySelector('span:not(.fx-dot)');if(text)text.textContent=active&&quality==='static'?'FX S':active&&quality!=='auto'?'FX L':'FX';
  }
  listen(window,'shikami:quality-change',updateFxLabel);
  function reconfigure() {
    const active = effectsEnabled();
    root.dataset.fx = active ? 'on' : 'off';
    updateFxLabel();
    resetMotion(); initReveal();
    carouselApi?.reconfigure();
    measure(); scheduleScroll();
    dispatchEvent(new Event('shikami:fx-change'));
  }
  listen(fxButton,'click', () => {
    if (fxButton.disabled) return;
    preferredFx = !preferredFx;
    try { localStorage.setItem(fxPreferenceKey, preferredFx ? 'on' : 'off'); } catch { /* Still usable for this visit. */ }
    reconfigure();
  });

  // A shared rotating 3D rig carries every card around one fixed orbit. The independent
  // face counter-rotation keeps artwork readable while the rig passes through depth.
  function makeCarousel() {
    const carousel = document.getElementById('project-carousel');
    const viewport = carousel.querySelector('.carousel-viewport');
    const rig = carousel.querySelector('.carousel-rig');
    const slides = [...carousel.querySelectorAll('.carousel-slide')];
    const sideButtons=slides.map(slide=>slide.querySelector('.carousel-side-select'));
    const controls = carousel.querySelector('.carousel-controls');
    const heading = carousel.querySelector('.carousel-heading');
    const status = carousel.querySelector('.carousel-status');
    const number = carousel.querySelector('.carousel-number');
    const dots = [...carousel.querySelectorAll('.carousel-dot')];
    const count = slides.length;
    if (count < 2 || dots.length !== count || sideButtons.some(button=>!button)) return null;
    // A 3D face is counter-rotated independently of its carriage. Chromium's
    // native hit test clips some of that visibly painted face against the
    // underlying carriage, making a large portion of an exposed card
    // unclickable. Measure the real projected corners ONLY on a click.
    // Zero-size probes never draw, affect layout, or receive pointer events.
    const faceProbes=slides.map(slide=>{
      const face=slide.querySelector('.carousel-face');
      return [[0,0],[100,0],[100,100],[0,100]].map(([x,y])=>{
        const probe=document.createElement('i');
        probe.className='carousel-face-probe';
        probe.setAttribute('aria-hidden','true');
        probe.style.left=`${x}%`;probe.style.top=`${y}%`;
        face.append(probe);
        return probe;
      });
    });
    function projectedFace(index,x,y){
      const vertices=faceProbes[index].map(probe=>{
        const rect=probe.getBoundingClientRect();
        return [rect.x,rect.y];
      });
      if(!vertices.every(([a,b])=>Number.isFinite(a)&&Number.isFinite(b)))return null;
      let sign=0,area=0;
      for(let i=0;i<vertices.length;i++){
        const [ax,ay]=vertices[i],[bx,by]=vertices[(i+1)%vertices.length];
        area+=ax*by-bx*ay;
        const cross=(bx-ax)*(y-ay)-(by-ay)*(x-ax);
        if(Math.abs(cross)<.1)continue;
        const direction=Math.sign(cross);
        if(sign&&direction!==sign)return null;
        sign=direction;
      }
      // An edge-on / effectively invisible face is not a click target.
      return sign&&Math.abs(area)>8?{index,area:Math.abs(area)}:null;
    }

    const step = 360/count;
    const baseAngles = slides.map((_,i) => i*step);
    let wheelAngle = 0, active = 0;
    let swipe = null, suppressClickUntil = 0, wheelDistance = 0, lastWheel = -1000;
    const normalize = i => ((i%count)+count)%count;
    function slot(i) {
      const wrapped=normalize(i-active);
      return wrapped>count/2 ? wrapped-count : wrapped;
    }
    function paintAngle(angle) {
      rig.style.setProperty('--wheel-angle', `${angle}deg`);
      slides.forEach((slide,i)=>{
        const distance=slot(i);
        slide.style.setProperty('--face-turn', `${-baseAngles[i]-angle-distance*43}deg`);
      });
    }
    function update() {
      paintAngle(wheelAngle);
      slides.forEach((slide,i) => {
        const current=i===active, distance=slot(i), article=slide.querySelector('.project-card');
        slide.style.setProperty('--base-angle', `${baseAngles[i]}deg`);
        // Both the rig and local face rotation interpolate continuously with identical easing.
        // paintAngle updates the individual faces for both drag and settle.
        slide.style.setProperty('--slide-opacity', current?'1':'0.69');
        slide.classList.toggle('is-active',current);
        slide.setAttribute('role','group');
        slide.setAttribute('aria-roledescription','слайд');
        slide.setAttribute('aria-label',`${i+1} из ${count}: ${slide.dataset.name}`);
        // Expose the side button as an accessible alternate control, not
        // the inactive project's links/content. The selected article is the
        // only one operable; no-JS still renders every original article.
        article.setAttribute('aria-hidden',String(!current));
        article.inert=!current;
        sideButtons[i].hidden=current;
        if (!('inert' in HTMLElement.prototype)) article.querySelectorAll('a, button').forEach(el=>{ if(current)el.removeAttribute('tabindex');else el.setAttribute('tabindex','-1'); });
        if(current) dots[i].setAttribute('aria-current','true'); else dots[i].removeAttribute('aria-current');
      });
      number.textContent = String(active+1).padStart(2,'0');
      status.textContent = `${slides[active].dataset.name} — ${active+1} из ${count}`;
      carousel.dataset.active = String(active);
    }
    function select(index) {
      if(mouseDrag?.active)return;
      index=normalize(index);
      if(index===active)return;
      const previous=slides[active];
      // Clicking or pressing Enter on the chosen side button hides it on
      // promotion. Return focus to the carousel instead of losing it.
      const focus=document.activeElement;
      const restoreFocus=previous.contains(focus)||sideButtons[index]===focus;
      let offset=normalize(index-active);
      if(offset>count/2)offset-=count;
      wheelAngle-=offset*step;
      active=index; update();
      if(restoreFocus)carousel.focus({preventScroll:true});
    }
    listen(carousel.querySelector('.orbit-prev'),'click',()=>select(active-1));
    listen(carousel.querySelector('.orbit-next'),'click',()=>select(active+1));
    dots.forEach((button,i)=>listen(button,'click',()=>select(i)));
    sideButtons.forEach((button,i)=>listen(button,'click',event=>{
      // Native Enter/Space and assistive-technology activations have no
      // pointer coordinate. Actual pointer clicks use projected hit testing
      // below, including points the browser incorrectly attributes to the rig.
      if(event.detail!==0||performance.now()<suppressClickUntil)return;
      if(i!==active)select(i);
    }));
    listen(carousel,'keydown',event=>{
      if (event.altKey||event.ctrlKey||event.metaKey||event.shiftKey) return;
      const key=event.key;
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(key))return;
      event.preventDefault();
      if(key==='ArrowLeft')select(active-1);else if(key==='ArrowRight')select(active+1);else select(key==='Home'?0:count-1);
    });
    let mouseDrag=null,dragFrame=0;
    function paintDrag(){
      dragFrame=0;
      if(mouseDrag?.active&&effectsEnabled())paintAngle(wheelAngle+mouseDrag.angle);
    }
    function settleDrag(cancel=false){
      const drag=mouseDrag;
      if(!drag)return;
      mouseDrag=null;
      if(dragFrame){cancelAnimationFrame(dragFrame);dragFrame=0;}
      viewport.classList.remove('is-grabbing');
      if(drag.active){
        suppressClickUntil=performance.now()+450;
        // Release capture before settling; lostpointercapture cannot run a
        // second selection because mouseDrag has already been cleared.
        if(viewport.hasPointerCapture(drag.id))viewport.releasePointerCapture(drag.id);
        const shift=cancel?0:Math.abs(drag.angle)>=step*.18
          ? Math.sign(drag.angle)*Math.max(1,Math.round(Math.abs(drag.angle/step))):0;
        if(shift)select(active-shift);else update();
      }
    }
    listen(viewport,'pointerdown',event=>{
      if(event.pointerType!=='mouse'||event.button!==0||!event.isPrimary||
          event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
      const interactive=event.target.closest('a,button,input,select,textarea,[contenteditable]');
      // Side selectors accept both a stationary press-to-select and a real
      // drag. Other interactive controls retain their native click behavior.
      if(interactive&&!interactive.classList.contains('carousel-side-select'))return;
      mouseDrag={id:event.pointerId,x:event.clientX,y:event.clientY,active:false,angle:0,
        pxPerStep:Math.max(135,Math.min(410,viewport.clientWidth*.32))};
    });
    listen(viewport,'pointermove',event=>{
      const drag=mouseDrag;
      if(!drag||event.pointerId!==drag.id||event.pointerType!=='mouse')return;
      if(!(event.buttons&1)){settleDrag(true);return;}
      const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
      if(!drag.active){
        if(Math.abs(dy)>9&&Math.abs(dy)>Math.abs(dx)){mouseDrag=null;return;}
        if(Math.abs(dx)<8||Math.abs(dx)<Math.abs(dy)*1.15)return;
        drag.active=true;
        viewport.classList.add('is-grabbing');
        getSelection()?.removeAllRanges();
        try{viewport.setPointerCapture(drag.id);}catch{settleDrag(true);return;}
      }
      event.preventDefault();
      drag.angle=Math.max(-step*1.49,Math.min(step*1.49,dx/drag.pxPerStep*step));
      if(effectsEnabled()&&!dragFrame)dragFrame=requestAnimationFrame(paintDrag);
    });
    listen(viewport,'pointerup',event=>{if(mouseDrag?.id===event.pointerId)settleDrag();});
    listen(viewport,'pointercancel',event=>{if(mouseDrag?.id===event.pointerId)settleDrag(true);});
    listen(viewport,'lostpointercapture',event=>{if(mouseDrag?.id===event.pointerId)settleDrag(true);});
    listen(viewport,'pointerleave',()=>{if(mouseDrag&&!mouseDrag.active)mouseDrag=null;});
    listen(window,'blur',()=>settleDrag(true));
    // Touch and pen retain the existing deliberate swipe without trapping
    // native vertical scrolling or zoom.
    listen(viewport,'pointerdown',event=>{
      if(event.pointerType!=='touch'&&event.pointerType!=='pen')return;
      swipe={x:event.clientX,y:event.clientY,id:event.pointerId};
    },{passive:true});
    listen(viewport,'pointerup',event=>{
      if(!swipe||event.pointerId!==swipe.id)return;
      const dx=event.clientX-swipe.x,dy=event.clientY-swipe.y;swipe=null;
      if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.35){suppressClickUntil=performance.now()+450;select(active+(dx<0?1:-1));}
    },{passive:true});
    listen(viewport,'pointercancel',()=>{swipe=null;},{passive:true});
    // A purposeful horizontal trackpad/wheel gesture (or Shift+wheel) rotates the orbit.
    // Ordinary vertical page scrolling, zoom and modifier shortcuts remain native.
    listen(viewport,'wheel',event=>{
      if(event.ctrlKey||event.altKey||event.metaKey)return;
      const horizontal=Math.abs(event.deltaX)>Math.abs(event.deltaY)*1.25 || event.shiftKey&&Math.abs(event.deltaY)>0;
      if(!horizontal)return;
      const delta=(Math.abs(event.deltaX)>Math.abs(event.deltaY)?event.deltaX:event.deltaY)*(event.deltaMode===1?16:event.deltaMode===2?viewport.clientWidth:1);
      if(!delta)return;
      event.preventDefault();
      if(performance.now()-lastWheel<440)return;
      wheelDistance+=delta;
      if(Math.abs(wheelDistance)>=50){select(active+(wheelDistance>0?1:-1));wheelDistance=0;lastWheel=performance.now();}
    },{passive:false});
    listen(viewport,'click',event=>{
      if(performance.now()<suppressClickUntil){event.preventDefault();event.stopImmediatePropagation();return;}
      if(event.detail===0||event.button!==0||event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return;
      const interactive=event.target.closest('a,button,input,select,textarea,[contenteditable]');
      const sideButton=interactive?.classList.contains('carousel-side-select');
      // Do not intercept real project actions or other native controls.
      if(interactive&&!sideButton)return;
      const x=event.clientX,y=event.clientY;
      // The center face is foreground and occludes the side faces. Its
      // content and native links must never become a side-card selection.
      if(projectedFace(active,x,y)){
        if(sideButton){event.preventDefault();event.stopImmediatePropagation();}
        return;
      }
      const candidates=[];
      slides.forEach((slide,index)=>{
        if(index===active)return;
        const face=projectedFace(index,x,y);
        if(face)candidates.push(face);
      });
      if(!candidates.length){
        if(sideButton){event.preventDefault();event.stopImmediatePropagation();}
        return;
      }
      // At rest side faces cannot overlap in the exposed region; during an
      // interpolation use the native hit if possible, then the larger (nearer)
      // projected face. No transforms are changed except the existing select.
      const nativeIndex=slides.indexOf(event.target.closest('.carousel-slide'));
      const chosen=candidates.find(item=>item.index===nativeIndex)||
        candidates.reduce((best,item)=>item.area>best.area?item:best);
      event.preventDefault();event.stopImmediatePropagation();
      select(chosen.index);carousel.focus({preventScroll:true});
    },true);
    carousel.setAttribute('role','region'); carousel.setAttribute('aria-roledescription','карусель'); carousel.setAttribute('aria-label','3D-карусель проектов'); carousel.tabIndex=0;
    controls.hidden=false; heading.hidden=false;
    update(); carousel.classList.add('carousel-enhanced');
    if ('IntersectionObserver' in window) {
      const observer=observe(([entry])=>{
        carousel.classList.toggle('carousel-visible',entry.isIntersecting);
        if(entry.isIntersecting)carousel.classList.add('carousel-in-view');
      },{threshold:.06,rootMargin:'32px 0px 32px 0px'});
      observer.observe(carousel);
    }else carousel.classList.add('carousel-in-view','carousel-visible');
    return {
      reconfigure(){settleDrag(true);if(!effectsEnabled())carousel.classList.add('carousel-in-view');},
      dispose(){settleDrag(true);faceProbes.flat().forEach(probe=>probe.remove());}
    };
  }
  carouselApi=makeCarousel();

  // Pause the avatar and decorative shapes off-screen. The global clip path lives in SVG defs.
  if ('IntersectionObserver' in window) {
    const stageObserver = observe(([entry]) => {
      hero.classList.toggle('hero-offscreen', !entry.isIntersecting);
      root.classList.toggle('hero-away', !entry.isIntersecting);
      if (!entry.isIntersecting) resetPointer();
    });
    stageObserver.observe(hero);
  }
  const interests=document.querySelector('.interests-section');
  if ('IntersectionObserver' in window) {
    const interestsObserver=observe(([entry])=>interests.classList.toggle('interests-visible',entry.isIntersecting),{threshold:.03});
    interestsObserver.observe(interests);
  }else interests.classList.add('interests-visible');
  const motionCards=[...interests.querySelectorAll('.interest-card,.music-panel')];
  if('IntersectionObserver' in window){
    const cardObserver=observe(entries=>{
      entries.forEach(entry=>entry.target.classList.toggle('motion-in-view',entry.isIntersecting));
    },{threshold:.08});
    motionCards.forEach(card=>cardObserver.observe(card));
  }else motionCards.forEach(card=>card.classList.add('motion-in-view'));
  function markPageVisibility(){root.dataset.pageHidden=String(document.hidden);}
  listen(document,'visibilitychange',markPageVisibility);markPageVisibility();
  // Pointer motion is decorative; native keyboard/focus and touch scrolling are not hijacked.
  listen(hero,'pointermove', pointerUpdate, { passive: true });
  listen(hero,'pointerleave', resetPointer, { passive: true });
  // A moving pointer must never destabilize the shared project rig. Only independent cards tilt.
  // Keep tilt coordinates anchored to the card's original rectangle, not
  // the moving transform. A pointer move cannot feed back into its own input.
  const tiltBounds=new Map();
  listen(window,'scroll',()=>tiltBounds.clear(),{passive:true});
  listen(window,'resize',()=>tiltBounds.clear(),{passive:true});
  for (const card of document.querySelectorAll('[data-tilt]:not(.project-card)')) {
    listen(card,'pointerenter',()=>tiltBounds.set(card,card.getBoundingClientRect()),{passive:true});
    listen(card,'pointermove', event => {
      if (!effectsEnabled() || !fine.matches || event.pointerType !== 'mouse') return;
      const rect=tiltBounds.get(card)??card.getBoundingClientRect();tiltBounds.set(card,rect);
      const x = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
      const y = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
      card.style.setProperty('--card-x', `${x * 100}%`);
      card.style.setProperty('--card-y', `${y * 100}%`);
      card.style.setProperty('--rx', `${(0.5 - y) * 6}deg`);
      card.style.setProperty('--ry', `${(x - 0.5) * 6}deg`);
    }, { passive: true });
    listen(card,'pointerleave', () => {
      card.style.removeProperty('--rx'); card.style.removeProperty('--ry');
    }, { passive: true });
  }
  listen(document,'focusin', event => event.target.closest('.reveal')?.classList.remove('is-pending'));
  listen(window,'scroll', scheduleScroll, { passive: true });
  listen(window,'resize', () => { measure(); scheduleScroll(); }, { passive: true });
  listen(reduce,'change', reconfigure); listen(forced,'change', reconfigure);
  listen(fine,'change', reconfigure);
  reconfigure();
  return ()=>{
    lifecycle.abort();
    resetMotion();
    for(const observer of observers)observer.disconnect();
    if(scrollFrame)cancelAnimationFrame(scrollFrame);
    carouselApi?.dispose?.();
    fxButton.hidden=true;
  };
}
