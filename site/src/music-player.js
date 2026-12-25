import {youtubeEmbedUrl,youtubeVideoId} from './music-source.js';

// Load the official API only after an explicit choice. No media requests
// are made by this application; the visible YouTube player owns playback.
let apiPromise;
function youtubeAPI(){
  if(window.YT?.Player)return Promise.resolve(window.YT);
  if(apiPromise)return apiPromise;
  apiPromise=new Promise((resolve,reject)=>{
    const previous=window.onYouTubeIframeAPIReady;
    const script=document.createElement('script');
    const cleanup=()=>{clearTimeout(timer);window.onYouTubeIframeAPIReady=previous;};
    const fail=()=>{cleanup();script.remove();reject(new Error('YouTube API unavailable'));};
    const timer=setTimeout(fail,12000);
    window.onYouTubeIframeAPIReady=()=>{
      cleanup();
      if(window.YT?.Player)resolve(window.YT);else reject(new Error('YouTube API unavailable'));
      if(typeof previous==='function')previous();
    };
    script.src='https://www.youtube.com/iframe_api';script.async=true;
    script.onerror=fail;document.head.append(script);
  }).catch(error=>{apiPromise=null;throw error;});
  return apiPromise;
}

export function mountMusicPlayer(){
  const panel=document.querySelector('.music-panel');
  const slot=panel?.querySelector('[data-youtube-slot]');
  if(!slot)return ()=>{};
  const mount=slot.querySelector('[data-player-mount]');
  const close=slot.querySelector('[data-player-close]');
  const status=slot.querySelector('[data-player-status]');
  const title=slot.querySelector('[data-now-title]');
  const artist=slot.querySelector('[data-now-artist]');
  const fallback=slot.querySelector('[data-player-link]');
  const cards=[...panel.querySelectorAll('a[data-youtube-id]')].filter(a=>youtubeVideoId(a.dataset.youtubeId));
  const hint=panel.querySelector('.music-hint');
  const lifecycle=new AbortController();
  const on=(target,event,fn)=>target.addEventListener(event,fn,{signal:lifecycle.signal});
  let active=null,player=null,ready=false,seq=0,state='idle',watchdog=0;
  function render(next,message=''){
    state=next;panel.dataset.playerState=next;status.textContent=message;
    for(const card of cards){
      const selected=active===card;
      card.dataset.selected=String(selected);card.setAttribute('aria-pressed',String(selected&&next==='playing'));
      card.setAttribute('aria-label',((selected&&next==='playing')?'Пауза: ':'Слушать: ')+card.querySelector('.track-title').textContent+' — '+card.querySelector('.track-artist').textContent);
    }
  }
  function teardown(){
    seq++;clearTimeout(watchdog);ready=false;
    try{player?.destroy();}catch{}
    player=null;mount.replaceChildren();
  }
  function stop(restore=false){
    const previous=active;
    teardown();active=null;slot.hidden=true;render('idle');
    if(restore)previous?.focus({preventScroll:true});
  }
  function visible(){
    const f=mount.querySelector('iframe');
    if(document.hidden||!f)return false;
    const b=f.getBoundingClientRect();
    const intersection=Math.max(0,Math.min(b.right,innerWidth)-Math.max(b.left,0))*Math.max(0,Math.min(b.bottom,innerHeight)-Math.max(b.top,0));
    return b.width>=200&&b.height>=200&&intersection>=b.width*b.height*.5;
  }
  function pauseIfHidden(){
    if(!active||visible())return;
    if(ready&&player){try{player.pauseVideo();}catch{}}
    else if(document.hidden)stop();
  }
  function error(message){
    teardown();render('error',message);
  }
  const observer='IntersectionObserver' in window?new IntersectionObserver(()=>pauseIfHidden(),{threshold:[0,.5,1]}):null;
  observer?.observe(mount);
  async function select(card){
    const id=card.dataset.youtubeId;
    if(active===card&&ready&&player&&state!=='error'){
      if(state==='playing')player.pauseVideo();
      else{
        mount.scrollIntoView({block:'nearest',behavior:'instant'});
        if(visible())player.playVideo();
      }
      return;
    }
    if(active===card&&state==='loading')return;
    teardown();active=card;const token=seq;
    title.textContent=card.querySelector('.track-title').textContent;
    artist.textContent=card.querySelector('.track-artist').textContent;
    fallback.href=card.href;
    slot.hidden=false;render('loading','Загрузка YouTube…');
    const iframe=document.createElement('iframe');
    iframe.title='YouTube: '+title.textContent;iframe.width='240';iframe.height='200';
    iframe.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';
    iframe.allowFullscreen=true;iframe.referrerPolicy='strict-origin-when-cross-origin';
    iframe.src=youtubeEmbedUrl(id,location.origin);
    mount.replaceChildren(iframe);mount.scrollIntoView({block:'nearest',behavior:'instant'});
    watchdog=setTimeout(()=>{if(token===seq&&!ready)error('YouTube не ответил. Открой запись по ссылке.');},16000);
    try{
      const YT=await youtubeAPI();if(token!==seq)return;
      player=new YT.Player(iframe,{
        events:{
          onReady:event=>{
            if(token!==seq)return;ready=true;clearTimeout(watchdog);
            render('ready','Нажми ▶ в плеере, если запуск заблокирован браузером.');
            if(visible())event.target.playVideo();
          },
          onStateChange:event=>{
            if(token!==seq)return;
            if(event.data===1){
              if(!visible()){event.target.pauseVideo();return;}
              render('playing','Воспроизводится');
            }else if(event.data===2)render('paused','На паузе');
            else if(event.data===0)render('ended','Воспроизведение завершено');
            else if(event.data===3)render('buffering','Загрузка…');
            else if(event.data===5)render('ready','Нажми ▶ в плеере.');
          },
          onAutoplayBlocked:()=>{if(token===seq)render('ready','Нажми ▶ в плеере для запуска.');},
          onError:()=>{if(token===seq)error('Встраивание записи недоступно. Открой её по ссылке.');}
        }
      });
    }catch{if(token===seq)error('YouTube не загрузился. Открой запись по ссылке.');}
  }
  for(const card of cards){
    card.dataset.enhanced='true';card.setAttribute('role','button');card.setAttribute('aria-pressed','false');
  }
  if(cards.length)hint.hidden=false;
  render('idle');
  on(panel,'click',event=>{
    const card=event.target.closest('a[data-enhanced="true"]');
    if(!card||event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    event.preventDefault();void select(card);
  });
  on(panel,'keydown',event=>{
    const card=event.target.closest('a[data-enhanced="true"]');
    if(card&&event.key===' '){event.preventDefault();void select(card);}
  });
  on(close,'click',()=>stop(true));
  on(document,'visibilitychange',pauseIfHidden);
  on(window,'pagehide',()=>stop());
  return ()=>{stop();observer?.disconnect();lifecycle.abort();hint.hidden=true;for(const card of cards){delete card.dataset.enhanced;delete card.dataset.selected;card.removeAttribute('role');card.removeAttribute('aria-pressed');}};
}
