import React from 'react';
import {navigation} from '../content.js';

export function SvgLibrary(){return (
  <svg className="svg-library" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
  <defs><clipPath id="portrait-photo-mask" clipPathUnits="objectBoundingBox"><path className="photo-mask-shape" d="M 0.50000 0.01000 C 0.57283 0.01000 0.64777 0.08071 0.71850 0.12155 C 0.78923 0.16238 0.88794 0.19192 0.92435 0.25500 C 0.96077 0.31808 0.93700 0.41833 0.93700 0.50000 C 0.93700 0.58167 0.96077 0.68192 0.92435 0.74500 C 0.88794 0.80808 0.78923 0.83762 0.71850 0.87845 C 0.64777 0.91929 0.57283 0.99000 0.50000 0.99000 C 0.42717 0.99000 0.35223 0.91929 0.28150 0.87845 C 0.21077 0.83762 0.11206 0.80808 0.07565 0.74500 C 0.03923 0.68192 0.06300 0.58167 0.06300 0.50000 C 0.06300 0.41833 0.03923 0.31808 0.07565 0.25500 C 0.11206 0.19192 0.21077 0.16238 0.28150 0.12155 C 0.35223 0.08071 0.42717 0.01000 0.50000 0.01000 Z" /></clipPath></defs>
  <symbol id="icon-left" viewBox="0 0 24 24"><path d="m14 6-6 6 6 6M8 12h12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></symbol>
  <symbol id="icon-right" viewBox="0 0 24 24"><path d="m10 6 6 6-6 6M16 12H4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></symbol>
  <symbol id="icon-spark" viewBox="0 0 24 24"><path d="M12 2c.7 6.5 3.5 9.3 10 10-6.5.7-9.3 3.5-10 10C11.3 15.5 8.5 12.7 2 12 8.5 11.3 11.3 8.5 12 2Z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /></symbol>
  <symbol id="icon-up-right" viewBox="0 0 24 24"><path d="M7 17 17 7M7 7h10v10" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></symbol>
  <symbol id="icon-down" viewBox="0 0 24 24"><path d="M12 4v16m-6-6 6 6 6-6" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></symbol>
  <symbol id="icon-github" viewBox="0 0 24 24"><path fill="currentColor" d="M12 .9a11.1 11.1 0 0 0-3.51 21.63c.55.1.76-.24.76-.54l-.01-2.07c-3.09.67-3.74-1.31-3.74-1.31-.5-1.28-1.24-1.62-1.24-1.62-1.01-.69.08-.68.08-.68 1.12.08 1.71 1.15 1.71 1.15.99 1.7 2.6 1.21 3.24.92.1-.72.39-1.21.71-1.49-2.47-.28-5.06-1.24-5.06-5.49 0-1.21.43-2.2 1.14-2.97-.11-.28-.49-1.41.11-2.94 0 0 .93-.3 3.05 1.14a10.6 10.6 0 0 1 5.55 0c2.12-1.44 3.05-1.14 3.05-1.14.6 1.53.22 2.66.11 2.94.71.77 1.14 1.76 1.14 2.97 0 4.26-2.59 5.2-5.07 5.48.4.35.76 1.03.76 2.08 0 1.51-.01 2.72-.01 3.09 0 .3.2.64.77.53A11.1 11.1 0 0 0 12 .9Z" /></symbol>
  <symbol id="icon-telegram" viewBox="0 0 24 24"><path fill="currentColor" d="M21.7 3.3c-.3-.3-.8-.4-1.3-.2L2.8 9.9c-1.2.5-1.2 1.2-.2 1.5l4.5 1.4 10.4-6.6c.5-.3.9-.1.5.2l-8.4 7.6-.3 4.6c.4 0 .6-.2.9-.5l2.2-2.1 4.5 3.3c.8.4 1.4.2 1.6-.8l3-13.9c.1-.5.2-1-.2-1.3Z" /></symbol>
  <symbol id="icon-mark" viewBox="0 0 32 32">
    <path fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" d="M25 6 8 16l16 9M7 6l17 10L8 26" />
    <circle cx="16" cy="16" r="2.15" fill="currentColor" />
  </symbol>
</svg>
);}
export function SkipLink(){return (
  <a className="skip-link" href="#main">К содержанию</a>
);}
export function Spacefield(){return (
  <canvas className="spacefield" id="spacefield" aria-hidden="true" data-running="false" data-frames="0" />
);}
export function SiteHeader(){return (
  <header className="site-header" aria-label="Навигация сайта"><nav className="nav-shell glass" aria-label="Основная навигация">
    <a className="nav-brand" href="#home" aria-label="Shikami — на главную">
      <span className="brand-mark"><svg aria-hidden="true"><use href="#icon-mark" /></svg></span>
      <span>shikami<span className="brand-period">.</span></span>
    </a>
    <div className="nav-links">{navigation.map(({href,label})=><a key={href} href={href}>{label}</a>)}</div>
    <div className="nav-tools">
      <button className="fx-toggle" type="button" hidden aria-pressed="false" aria-label="Включить визуальные эффекты">
        <svg aria-hidden="true"><use href="#icon-spark" /></svg>
        <span>FX</span>
        <span className="fx-dot" aria-hidden="true" />
      </button>
      <a className="nav-github" href="https://github.com/Sh1kami" aria-label="GitHub Sh1kami">
        <svg aria-hidden="true"><use href="#icon-github" /></svg>
        <span>GitHub</span>
        <svg className="mini-arrow" aria-hidden="true"><use href="#icon-up-right" /></svg>
      </a>
    </div>
    <div className="reading-progress" aria-hidden="true"><span /></div>
  </nav></header>
);}
export function SiteFooter(){return (
  <footer className="site-footer wrap">
  <a className="nav-brand" href="#home" aria-label="Shikami — наверх">
    <span className="brand-mark"><svg aria-hidden="true"><use href="#icon-mark" /></svg></span>
    <span>shikami<span className="brand-period">.</span></span>
  </a>
  <span>Личное портфолио · Shikami</span>
  <a className="back-to-top" href="#home">Наверх <svg aria-hidden="true"><use href="#icon-up-right" /></svg></a>
</footer>
);}
