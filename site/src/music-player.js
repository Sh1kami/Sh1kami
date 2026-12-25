import {youtubePlayerUrl} from './music-source.js';

// Lightweight progressive enhancement. The player exists only in response to
// a click, and the native dialog keeps focus contained without extra runtime.
export function mountMusicPlayer(){
  const panel=document.querySelector('.music-panel');
  const dialog=panel?.querySelector('#music-player-dialog');
  if(!dialog||typeof dialog.showModal!=='function')return ()=>{};
  const mount=dialog.querySelector('[data-player-mount]');
  const title=dialog.querySelector('#music-player-title');
  const artist=dialog.querySelector('[data-player-artist]');
  const fallback=dialog.querySelector('[data-player-link]');
  const close=dialog.querySelector('[data-player-close]');
  const lifecycle=new AbortController();
  const on=(target,type,fn)=>target.addEventListener(type,fn,{signal:lifecycle.signal});
  let opener=null;
  function clearPlayer(){
    // Removing the iframe stops any playback, even if its API or network failed.
    mount.replaceChildren();
    if(opener){opener.focus({preventScroll:true});opener=null;}
  }
  on(panel,'click',event=>{
    const link=event.target.closest('a[data-youtube-video-id]');
    if(!link||event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    const src=youtubePlayerUrl(link.dataset.youtubeVideoId);
    if(!src||dialog.open)return;
    event.preventDefault();
    opener=link;
    title.textContent=link.querySelector('.track-title').textContent;
    artist.textContent=link.querySelector('.track-artist').textContent;
    fallback.href='https://www.youtube.com/watch?v='+link.dataset.youtubeVideoId;
    const iframe=document.createElement('iframe');
    iframe.title='Плеер YouTube: '+title.textContent;
    iframe.allow='encrypted-media; picture-in-picture; fullscreen';
    iframe.allowFullscreen=true;
    iframe.referrerPolicy='strict-origin-when-cross-origin';
    iframe.src=src;
    // showModal first so the externally hosted player is never a hidden audio stream.
    dialog.showModal();
    mount.replaceChildren(iframe);
    close.focus();
  });
  on(close,'click',()=>dialog.close());
  on(dialog,'close',clearPlayer);
  on(window,'pagehide',()=>{
    if(dialog.open){dialog.close();clearPlayer();}
  });
  return ()=>{
    if(dialog.open)dialog.close();
    clearPlayer();
    lifecycle.abort();
  };
}
