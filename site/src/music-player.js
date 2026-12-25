import {spotifyTrackId} from './music-source.js';

const API_URL='https://open.spotify.com/embed/iframe-api/v1';

// Official player, fetched only after the visitor explicitly selects a track.
// One visible compact player, no media proxy or access to its audio samples.
export function mountMusicPlayer(){
  const panel=document.querySelector('.music-panel');
  const shell=panel?.querySelector('#music-player-inline');
  if(!shell)return ()=>{};
  const links=[...panel.querySelectorAll('[data-spotify-id]')];
  const slot=shell.querySelector('[data-player-mount]');
  const status=panel.querySelector('[data-player-status]');
  const fallback=shell.querySelector('[data-player-link]');
  const close=shell.querySelector('[data-player-close]');
  const nowTitle=panel.querySelector('[data-now-title]');
  const nowArtist=panel.querySelector('[data-now-artist]');
  const nowTime=panel.querySelector('[data-now-time]');
  const lifecycle=new AbortController();
  const on=(target,type,fn)=>target.addEventListener(type,fn,{signal:lifecycle.signal});
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let controller=null,selected=null,state='idle',generation=0,apiPromise=null,api=null,script=null,apiTimeout=0,apiReject=null,attemptTimer=0,controllerTimer=0,disposed=false;
  const oldReady=window.onSpotifyIframeApiReady;
  for(const link of links){link.setAttribute('role','button');link.setAttribute('aria-pressed','false');}

  const title=link=>link.querySelector('.track-title').textContent;
  const artist=link=>link.querySelector('.track-artist').textContent;
  const uri=link=>'spotify:track:'+link.dataset.spotifyId;
  function clock(ms){
    if(!Number.isFinite(ms)||ms<0)return '0:00';
    const n=Math.floor(ms/1000);
    return Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
  }
  function updateProgress(position,duration){
    if(!selected)return;
    const valid=Number.isFinite(position)&&position>=0&&Number.isFinite(duration)&&duration>0;
    const fraction=valid?Math.min(position/duration,1):0;
    selected.style.setProperty('--track-progress',String(fraction));
    nowTime.textContent=valid?clock(position)+' / '+clock(duration):'';
  }
  function render(next,message){
    state=next;panel.dataset.audioState=next;
    for(const link of links){
      const active=selected===link,playing=active&&next==='playing';
      link.dataset.active=String(active);link.dataset.playing=String(playing);
      link.setAttribute('aria-pressed',String(playing));
      link.querySelector('.track-label').textContent=active?({playing:'Пауза',loading:'Загрузка…',buffering:'Буферизация…',ready:'Слушать',paused:'Продолжить',ended:'Повторить',error:'Открыть плеер'}[next]||'Spotify · плеер'):'Spotify · плеер';
    }
    status.textContent=message||({idle:'Выбери трек: откроется официальный плеер Spotify.',playing:'Воспроизводится',loading:'Загружается Spotify…',buffering:'Буферизация…',ready:'Нажми ▶ в плеере Spotify, если звук не начался.',paused:'На паузе',ended:'Воспроизведение завершено',error:'Плеер недоступен. Открой запись на Spotify.'}[next]||'');
  }
  function cancelAttempt(){clearTimeout(attemptTimer);attemptTimer=0;}
  function destroyController(){
    cancelAttempt();clearTimeout(controllerTimer);controllerTimer=0;
    if(controller){
      try{controller.pause();}catch{}
      try{controller.destroy();}catch{}
      controller=null;
    }
    slot.replaceChildren();
  }
  function closePlayer(restore=false){
    const link=selected;
    generation++;selected=null;destroyController();shell.hidden=true;render('idle');
    if(link){link.style.removeProperty('--track-progress');if(restore)link.focus({preventScroll:true});}
    nowTitle.textContent='Выбери трек';nowArtist.textContent='Официальный плеер Spotify';nowTime.textContent='';
  }
  function getApi(){
    if(api)return Promise.resolve(api);
    if(apiPromise)return apiPromise;
    apiPromise=new Promise((resolve,reject)=>{
      apiReject=reject;
      const fail=()=>{
        clearTimeout(apiTimeout);apiTimeout=0;apiReject=null;
        script?.remove();script=null;
        if(window.onSpotifyIframeApiReady===ready)window.onSpotifyIframeApiReady=oldReady;
        apiPromise=null;reject(new Error('Spotify unavailable'));
      };
      const ready=value=>{
        if(disposed)return fail();
        if(!value||typeof value.createController!=='function')return fail();
        clearTimeout(apiTimeout);apiTimeout=0;apiReject=null;api=value;
        if(window.onSpotifyIframeApiReady===ready)window.onSpotifyIframeApiReady=oldReady;
        resolve(value);
      };
      window.onSpotifyIframeApiReady=ready;
      script=document.createElement('script');
      script.src=API_URL;script.async=true;script.onerror=fail;
      apiTimeout=setTimeout(fail,12000);
      document.head.append(script);
    });
    return apiPromise;
  }
  function tryPlay(token,player){
    if(token!==generation||player!==controller)return;
    cancelAttempt();
    try{
      // A click selects the provider content; some browsers require the
      // user to press the visible built-in play button as a second gesture.
      const result=player.play();
      if(result&&typeof result.catch==='function')result.catch(()=>{});
    }catch{}
    attemptTimer=setTimeout(()=>{
      if(token===generation&&state!=='playing'&&state!=='buffering')render('ready');
    },1800);
  }
  function bindPlayer(player,token,link){
    if(disposed||token!==generation){
      try{player.destroy();}catch{}return;
    }
    controller=player;
    player.addListener('ready',()=>{
      if(token!==generation||controller!==player)return;
      clearTimeout(controllerTimer);controllerTimer=0;render('ready');
      tryPlay(token,player);
    });
    player.addListener('playback_started',event=>{
      if(token!==generation||controller!==player||event?.data?.playingURI!==uri(link))return;
      cancelAttempt();render('playing');
    });
    player.addListener('playback_update',event=>{
      const data=event?.data;
      if(token!==generation||controller!==player||data?.playingURI!==uri(link))return;
      updateProgress(data.position,data.duration);
      if(data.isBuffering===true){cancelAttempt();render('buffering');}
      else if(data.isPaused===false){cancelAttempt();render('playing');}
      else if(data.isPaused===true){
        cancelAttempt();
        render(Number.isFinite(data.duration)&&data.duration>0&&data.position>=data.duration?'ended':'paused');
      }
    });
  }
  async function select(link){
    const id=spotifyTrackId(link.dataset.spotifyId);
    if(!id)return;
    if(selected===link&&controller){
      if(state==='playing'||state==='buffering'){try{controller.pause();}catch{}}
      else tryPlay(generation,controller);
      return;
    }
    const token=++generation;
    if(selected)selected.style.removeProperty('--track-progress');
    selected=link;destroyController();
    nowTitle.textContent=title(link);nowArtist.textContent=artist(link);nowTime.textContent='';
    fallback.href='https://open.spotify.com/track/'+id;
    shell.hidden=false;render('loading');
    if(slot.getBoundingClientRect().width<280){
      render('error','Для плеера Spotify нужно больше места. Можно открыть запись на Spotify.');
      return;
    }
    try{
      const library=await getApi();
      if(disposed||token!==generation)return;
      const host=document.createElement('div');slot.replaceChildren(host);
      controllerTimer=setTimeout(()=>{if(token===generation&&state==='loading'){generation++;destroyController();render('error');}},10000);
      library.createController(host,{uri:'spotify:track:'+id,width:'100%',height:152,preferVideo:false},player=>bindPlayer(player,token,link));
      shell.scrollIntoView({block:'nearest',behavior:reduced.matches?'instant':'smooth'});
    }catch{
      if(token===generation){destroyController();render('error');}
    }
  }
  on(panel,'click',event=>{
    const link=event.target.closest('a[data-spotify-id]');
    if(!link||event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    if(!spotifyTrackId(link.dataset.spotifyId))return;
    event.preventDefault();void select(link);
  });
  on(panel,'keydown',event=>{
    const link=event.target.closest('a[data-spotify-id]');
    if(link&&event.key===' '){event.preventDefault();void select(link);}
  });
  on(close,'click',()=>closePlayer(true));
  on(window,'resize',()=>{if(selected&&!shell.hidden&&slot.getBoundingClientRect().width<280){generation++;destroyController();render('error','Для плеера Spotify нужно больше места. Можно открыть запись на Spotify.');}});
  on(window,'pagehide',()=>closePlayer());
  return ()=>{
    disposed=true;closePlayer();lifecycle.abort();
    clearTimeout(apiTimeout);apiReject?.(new Error('Player disposed'));
    script?.remove();
    window.onSpotifyIframeApiReady=oldReady;
    for(const link of links){link.removeAttribute('role');link.removeAttribute('aria-pressed');}
  };
}
