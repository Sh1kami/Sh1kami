import {mountPortfolioInteractions} from '../script.js';
import {mountMusicPlayer} from './music-player.js';

/** The portfolio's existing imperative DOM and Canvas effects are a tiny
 * progressive enhancement, independent of React's rendering lifecycle. */
export function mountPortfolioEffects(){
  const disposeInteractions=mountPortfolioInteractions();
  const disposeMusic=mountMusicPlayer();
  performance.mark('portfolio-controls-ready');
  let active=true,disposeSpace,frame=0,idle=0,timer=0;
  const start=async()=>{
    try{
      const {mountSpacefield}=await import('../space.js');
      if(active){disposeSpace=mountSpacefield();performance.mark('portfolio-decoration-ready');}
    }catch(error){
      // Canvas is decorative: a failed module must never hide the page.
      console.error('Portfolio decoration unavailable',error);
    }
  };
  // Essential native controls work immediately. Only after a paint and
  // an idle opportunity request the optional procedural Canvas module.
  const afterAssets=()=>{
    frame=requestAnimationFrame(()=>{
      if(!active)return;
      if('requestIdleCallback' in window)idle=requestIdleCallback(()=>void start(),{timeout:900});
      else timer=setTimeout(()=>void start(),0);
    });
  };
  // Do not compete with the asynchronously decoded crisp hero imagery.
  // Its fixed-dimension HTML and all real controls are already available.
  if(document.readyState==='complete')afterAssets();
  else window.addEventListener('load',afterAssets,{once:true});
  return ()=>{
    active=false;
    window.removeEventListener('load',afterAssets);
    cancelAnimationFrame(frame);
    if(idle&&'cancelIdleCallback' in window)cancelIdleCallback(idle);
    clearTimeout(timer);
    disposeSpace?.();
    disposeInteractions?.();
    disposeMusic?.();
  };
}
