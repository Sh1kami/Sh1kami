/* Progressive enhancement: the static projects and links remain available without JavaScript. */
(() => {
  'use strict';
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
    revealObserver?.disconnect();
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
    revealObserver = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        if (isIntersecting) {
          target.classList.remove('is-pending');
          revealObserver.unobserve(target);
        }
      }
    }, { threshold: 0.05, rootMargin: '0px 0px 32px 0px' });
    root.classList.add('motion-ready');
    for (const el of reveals) {
      if (el.getBoundingClientRect().top > innerHeight + 15) {
        el.classList.add('is-pending');
        revealObserver.observe(el);
      }
    }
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
  addEventListener('shikami:quality-change',updateFxLabel);
  function reconfigure() {
    const active = effectsEnabled();
    root.dataset.fx = active ? 'on' : 'off';
    updateFxLabel();
    resetMotion(); initReveal();
    carouselApi?.reconfigure();
    measure(); scheduleScroll();
    dispatchEvent(new Event('shikami:fx-change'));
  }
  fxButton.addEventListener('click', () => {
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
    const controls = carousel.querySelector('.carousel-controls');
    const heading = carousel.querySelector('.carousel-heading');
    const status = carousel.querySelector('.carousel-status');
    const number = carousel.querySelector('.carousel-number');
    const dots = [...carousel.querySelectorAll('.carousel-dot')];
    const count = slides.length;
    if (count < 2 || dots.length !== count) return null;
    const step = 360/count;
    const baseAngles = slides.map((_,i) => i*step);
    let wheelAngle = 0, active = 0;
    let swipe = null, suppressClickUntil = 0, wheelDistance = 0, lastWheel = -1000;
    const normalize = i => ((i%count)+count)%count;
    function slot(i) {
      const wrapped=normalize(i-active);
      return wrapped>count/2 ? wrapped-count : wrapped;
    }
    function update() {
      rig.style.setProperty('--wheel-angle', `${wheelAngle}deg`);
      slides.forEach((slide,i) => {
        const current=i===active, distance=slot(i), article=slide.querySelector('.project-card');
        slide.style.setProperty('--base-angle', `${baseAngles[i]}deg`);
        // Both the rig and local face rotation interpolate continuously with identical easing.
        slide.style.setProperty('--face-turn', `${-baseAngles[i]-wheelAngle-distance*43}deg`);
        slide.style.setProperty('--slide-opacity', current?'1':'0.69');
        slide.classList.toggle('is-active',current);
        slide.setAttribute('role','group');
        slide.setAttribute('aria-roledescription','слайд');
        slide.setAttribute('aria-label',`${i+1} из ${count}: ${slide.dataset.name}`);
        slide.setAttribute('aria-hidden',String(!current));
        article.inert=!current;
        if (!('inert' in HTMLElement.prototype)) article.querySelectorAll('a, button').forEach(el=>{ if(current)el.removeAttribute('tabindex');else el.setAttribute('tabindex','-1'); });
        if(current) dots[i].setAttribute('aria-current','true'); else dots[i].removeAttribute('aria-current');
      });
      number.textContent = String(active+1).padStart(2,'0');
      status.textContent = `${slides[active].dataset.name} — ${active+1} из ${count}`;
      carousel.dataset.active = String(active);
    }
    function select(index) {
      index=normalize(index);
      if(index===active)return;
      const previous=slides[active];
      const restoreFocus=previous.contains(document.activeElement);
      let offset=normalize(index-active);
      if(offset>count/2)offset-=count;
      wheelAngle-=offset*step;
      active=index; update();
      if(restoreFocus)carousel.focus({preventScroll:true});
    }
    carousel.querySelector('.orbit-prev').addEventListener('click',()=>select(active-1));
    carousel.querySelector('.orbit-next').addEventListener('click',()=>select(active+1));
    dots.forEach((button,i)=>button.addEventListener('click',()=>select(i)));
    slides.forEach((slide,i)=>slide.addEventListener('click',()=>{
      if(performance.now()<suppressClickUntil)return;
      if(i!==active)select(i);
    }));
    carousel.addEventListener('keydown',event=>{
      if (event.altKey||event.ctrlKey||event.metaKey||event.shiftKey) return;
      const key=event.key;
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(key))return;
      event.preventDefault();
      if(key==='ArrowLeft')select(active-1);else if(key==='ArrowRight')select(active+1);else select(key==='Home'?0:count-1);
    });
    viewport.addEventListener('pointerdown',event=>{
      if(event.pointerType!=='touch'&&event.pointerType!=='pen')return;
      swipe={x:event.clientX,y:event.clientY,id:event.pointerId};
    },{passive:true});
    viewport.addEventListener('pointerup',event=>{
      if(!swipe||event.pointerId!==swipe.id)return;
      const dx=event.clientX-swipe.x,dy=event.clientY-swipe.y;swipe=null;
      if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.35){suppressClickUntil=performance.now()+450;select(active+(dx<0?1:-1));}
    },{passive:true});
    viewport.addEventListener('pointercancel',()=>{swipe=null;},{passive:true});
    // A purposeful horizontal trackpad/wheel gesture (or Shift+wheel) rotates the orbit.
    // Ordinary vertical page scrolling, zoom and modifier shortcuts remain native.
    viewport.addEventListener('wheel',event=>{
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
    viewport.addEventListener('click',event=>{
      if(performance.now()<suppressClickUntil){event.preventDefault();event.stopImmediatePropagation();}
    },true);
    carousel.setAttribute('role','region'); carousel.setAttribute('aria-roledescription','карусель'); carousel.setAttribute('aria-label','3D-карусель проектов'); carousel.tabIndex=0;
    controls.hidden=false; heading.hidden=false;
    update(); carousel.classList.add('carousel-enhanced');
    if ('IntersectionObserver' in window) {
      const observer=new IntersectionObserver(([entry])=>{
        carousel.classList.toggle('carousel-visible',entry.isIntersecting);
        if(entry.isIntersecting)carousel.classList.add('carousel-in-view');
      },{threshold:.06,rootMargin:'32px 0px 32px 0px'});
      observer.observe(carousel);
    }else carousel.classList.add('carousel-in-view','carousel-visible');
    return {reconfigure(){if(!effectsEnabled())carousel.classList.add('carousel-in-view');}};
  }
  carouselApi=makeCarousel();

  // Pause the avatar and decorative shapes off-screen. The global clip path lives in SVG defs.
  if ('IntersectionObserver' in window) {
    const stageObserver = new IntersectionObserver(([entry]) => {
      hero.classList.toggle('hero-offscreen', !entry.isIntersecting);
      root.classList.toggle('hero-away', !entry.isIntersecting);
      if (!entry.isIntersecting) resetPointer();
    });
    stageObserver.observe(hero);
  }
  const interests=document.querySelector('.interests-section');
  if ('IntersectionObserver' in window) {
    const interestsObserver=new IntersectionObserver(([entry])=>interests.classList.toggle('interests-visible',entry.isIntersecting),{threshold:.03});
    interestsObserver.observe(interests);
  }else interests.classList.add('interests-visible');
  // Pointer motion is decorative; native keyboard/focus and touch scrolling are not hijacked.
  hero.addEventListener('pointermove', pointerUpdate, { passive: true });
  hero.addEventListener('pointerleave', resetPointer, { passive: true });
  // A moving pointer must never destabilize the shared project rig. Only independent cards tilt.
  for (const card of document.querySelectorAll('[data-tilt]:not(.project-card)')) {
    card.addEventListener('pointermove', event => {
      if (!effectsEnabled() || !fine.matches || event.pointerType !== 'mouse') return;
      const rect = card.getBoundingClientRect();
      const x = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
      const y = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
      card.style.setProperty('--card-x', `${x * 100}%`);
      card.style.setProperty('--card-y', `${y * 100}%`);
      card.style.setProperty('--rx', `${(0.5 - y) * 6}deg`);
      card.style.setProperty('--ry', `${(x - 0.5) * 6}deg`);
    }, { passive: true });
    card.addEventListener('pointerleave', () => {
      card.style.removeProperty('--rx'); card.style.removeProperty('--ry');
    }, { passive: true });
  }
  document.addEventListener('focusin', event => event.target.closest('.reveal')?.classList.remove('is-pending'));
  window.addEventListener('scroll', scheduleScroll, { passive: true });
  window.addEventListener('resize', () => { measure(); scheduleScroll(); }, { passive: true });
  reduce.addEventListener('change', reconfigure); forced.addEventListener('change', reconfigure);
  fine.addEventListener('change', reconfigure);
  reconfigure();
})();
