import React,{createElement} from 'react';
import {hydrateRoot,createRoot} from 'react-dom/client';
import {resolveIsland,islandProps} from './island-registry.js';

const loaders=import.meta.glob('./islands/*.jsx');

/** Called only when a real island exists in the production prerender.
 * Each island owns its subtree; legacy scene effects must not mutate it. */
export function mountReactIslands(root){
  let mounted=true;
  const instances=[];
  for(const host of root.querySelectorAll('[data-react-island]')){
    const load=resolveIsland(host.dataset.reactIsland,loaders);
    if(!load)continue; // Keep a static fail-safe rendering if absent.
    Promise.resolve().then(load).then(module=>{
      if(!mounted)return;
      const props=islandProps(host.dataset.islandProps);
      const element=createElement(module.default,props);
      if(host.hasChildNodes())instances.push(hydrateRoot(host,element));
      else{
        const renderer=createRoot(host);renderer.render(element);instances.push(renderer);
      }
    }).catch(error=>console.error('React island unavailable',error));
  }
  return ()=>{mounted=false;instances.forEach(instance=>instance.unmount());};
}
