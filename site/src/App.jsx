import React from 'react';
import {SkipLink,Spacefield,SvgLibrary,SiteHeader,SiteFooter} from './components/Chrome.jsx';
import {Hero} from './components/Hero.jsx';
import {Projects} from './components/Projects.jsx';
import {Interests} from './components/Interests.jsx';
import {About,Contact} from './components/AboutContact.jsx';

/** Authored React page, prerendered at build time. The static scene has no
 * React client ownership; future stateful components become opt-in islands. */
export function App(){
  return <>
    <SkipLink/>
    <Spacefield/>
    <SvgLibrary/>
    <SiteHeader/>
    <main id="main">
      <Hero/>
      <Projects/>
      <Interests/>
      <About/>
      <Contact/>
    </main>
    <SiteFooter/>
  </>;
}
