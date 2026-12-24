import {mountPortfolioEffects} from './effects.js';
import '../styles.css';
import './interactions.css';

const host=document.getElementById('app');
if(!host)throw new Error('Missing portfolio application root');
// Production: the entire React-authored document already exists. Hydrating
// its hundreds of static SVG/HUD elements would do needless work on slow PCs.
// Start existing accessible controls immediately, then lazy-load decoration.
let stop;
if(host.hasChildNodes()){
  stop=mountPortfolioEffects();
  // Only an ACTUAL future island can request React's client runtime.
  if(host.querySelector('[data-react-island]')){
    let disposeReact,active=true;
    import('./islands-client.jsx').then(({mountReactIslands})=>{
      if(active)disposeReact=mountReactIslands(host);
    }).catch(error=>console.error('React island unavailable',error));
    const disposeEffects=stop;
    stop=()=>{active=false;disposeReact?.();disposeEffects();};
  }
}else if(import.meta.env.DEV){
  // Vite dev server doesn't prerender the HTML file. Render the same authored
  // tree with React here; this branch is removed from production.
  import('./entry-dev.jsx').then(({mountDev})=>{stop=mountDev(host);});
}else{
  throw new Error('The production portfolio must be prerendered');
}
if(import.meta.hot)import.meta.hot.dispose(()=>stop?.());
