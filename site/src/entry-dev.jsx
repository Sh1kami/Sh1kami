import React,{useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import {App} from './App.jsx';
import {mountPortfolioEffects} from './effects.js';

function DevelopmentApp(){
  useEffect(()=>mountPortfolioEffects(),[]);
  return <App/>;
}
export function mountDev(host){
  const root=createRoot(host);
  root.render(<DevelopmentApp />);
  return ()=>root.unmount();
}
