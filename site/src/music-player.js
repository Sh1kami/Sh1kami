import {bandcampPlayerUrl} from './music-source.js';

// Official visible Bandcamp widget, opened only by a visitor's click.
// No documented playback events means no simulated playing state, progress,
// spectrum or spinning platter. The user controls playback in the widget.
export function mountMusicPlayer(){
  const panel=document.querySelector('.music-panel');
  const shell=panel?.querySelector('#music-player-inline');
  if(!shell)return ()=>{};
  const links=[...panel.querySelectorAll('[data-bandcamp-id]')];
  const slot=shell.querySelector('[data-player-mount]');
  const status=panel.querySelector('[data-player-status]');
  const fallback=shell.querySelector('[data-player-link]');
  const close=shell.querySelector('[data-player-close]');
  const nowTitle=panel.querySelector('[data-now-title]');
  const nowArtist=panel.querySelector('[data-now-artist]');
  const lifecycle=new AbortController();
  const on=(target,type,fn)=>target.addEventListener(type,fn,{signal:lifecycle.signal});
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let selected=null;
  for(const link of links){
    link.setAttribute('role','button');
    link.setAttribute('aria-controls','music-player-inline');
    link.setAttribute('aria-expanded','false');
  }
  function update(){
    for(const link of links){
      const active=selected===link;
      link.dataset.active=String(active);
      link.setAttribute('aria-expanded',String(active));
      link.querySelector('.track-label').textContent=active?'Плеер открыт':'Bandcamp · плеер';
    }
  }
  function closePlayer(restore=false){
    const old=selected;selected=null;
    slot.replaceChildren();shell.hidden=true;update();
    nowTitle.textContent='Выбери трек';nowArtist.textContent='Избранная музыкальная коллекция';
    status.textContent='Выбери карточку с плеером Bandcamp.';
    if(restore)old?.focus({preventScroll:true});
  }
  function select(link){
    const src=bandcampPlayerUrl(link.dataset.bandcampId);
    if(!src)return;
    if(selected===link){
      shell.scrollIntoView({block:'nearest',behavior:reduced.matches?'instant':'smooth'});
      return;
    }
    slot.replaceChildren();
    selected=link;update();
    nowTitle.textContent=link.querySelector('.track-title').textContent;
    nowArtist.textContent=link.querySelector('.track-artist').textContent;
    fallback.href=link.href;
    shell.hidden=false;
    status.textContent='Плеер открыт. Нажми ▶ в самом Bandcamp. После нескольких полных прослушиваний сервис может предложить купить запись.';
    const iframe=document.createElement('iframe');
    iframe.title='Bandcamp: '+nowTitle.textContent;
    iframe.width='100%';iframe.height='120';
    iframe.referrerPolicy='strict-origin-when-cross-origin';
    iframe.src=src;
    slot.replaceChildren(iframe);
    shell.scrollIntoView({block:'nearest',behavior:reduced.matches?'instant':'smooth'});
  }
  on(panel,'click',event=>{
    const link=event.target.closest('a[data-bandcamp-id]');
    if(!link||event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    if(!bandcampPlayerUrl(link.dataset.bandcampId))return;
    event.preventDefault();select(link);
  });
  on(panel,'keydown',event=>{
    const link=event.target.closest('a[data-bandcamp-id]');
    if(link&&event.key===' '){event.preventDefault();select(link);}
  });
  on(close,'click',()=>closePlayer(true));
  on(window,'pagehide',()=>closePlayer());
  return ()=>{
    closePlayer();lifecycle.abort();
    for(const link of links){
      link.removeAttribute('role');link.removeAttribute('aria-controls');link.removeAttribute('aria-expanded');
    }
  };
}
