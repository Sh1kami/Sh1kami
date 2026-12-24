import React from 'react';
import {asset} from '../content.js';

// Source PNGs remain exact, with a byte-for-byte decoded RGBA-identical
// lossless WebP for bandwidth-constrained clients. Fixed dimensions prevent
// layout shifts; the browser selects one format natively.
function PortraitPicture({name,className,width,height,alt}){
  return <picture className="profile-picture">
    <source type="image/webp" srcSet={asset(name+'.webp')}/>
    <img className={className} src={asset(name+'.png')} width={width} height={height}
      alt={alt} decoding="async" fetchPriority="high"/>
  </picture>;
}


export function HeroStage(){return (
  <div className="hero-stage" aria-hidden="true">
  <div className="schematic-grid" />
  <div className="hud-frame">
    <i className="hud-corner hc-tl" />
    <i className="hud-corner hc-tr" />
    <i className="hud-corner hc-bl" />
    <i className="hud-corner hc-br" />
    <span className="hud-rule hud-rule-left" />
    <span className="hud-rule hud-rule-right" />
    <span className="hud-axis" />
    <span className="hud-side-ticks" />
  </div>
  <div className="hero-floor" />
</div>
);}
export function Portrait(){return (
  <div className="portrait-composition" data-art="separate">
  <div className="portrait-banner">
    <PortraitPicture name="profile-banner" className="profile-banner-image" width={1983} height={793} alt="Монохромный манга-баннер с глазами персонажа"/>
  </div>
  <div className="portrait-hud" aria-hidden="true">
    <i />
    <i />
    <i />
    <i />
    <span className="portrait-hud-l">ID / SH1KAMI</span>
    <span className="portrait-hud-r">MONO / 01</span>
  </div>
  <div className="avatar-frame">
    <svg className="expressive-frame" viewBox="0 0 220 220" aria-hidden="true">
      <defs><linearGradient id="expressive-glass" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#d0d0d0" stopOpacity=".63" />
          <stop offset=".33" stopColor="#252525" stopOpacity=".78" />
          <stop offset=".62" stopColor="#979797" stopOpacity=".41" />
          <stop offset="1" stopColor="#e7e7e7" stopOpacity=".76" />
        </linearGradient></defs>
      <path className="expressive-shape" d="M 110.0 10.0 C 125.7 10.0 142.6 20.3 157.0 28.6 C 171.4 36.9 188.8 46.4 196.6 60.0 C 204.4 73.6 204.0 93.3 204.0 110.0 C 204.0 126.7 204.4 146.4 196.6 160.0 C 188.8 173.6 171.4 183.1 157.0 191.4 C 142.6 199.7 125.7 210.0 110.0 210.0 C 94.3 210.0 77.4 199.7 63.0 191.4 C 48.6 183.1 31.2 173.6 23.4 160.0 C 15.6 146.4 16.0 126.7 16.0 110.0 C 16.0 93.3 15.6 73.6 23.4 60.0 C 31.2 46.4 48.6 36.9 63.0 28.6 C 77.4 20.3 94.3 10.0 110.0 10.0 Z" fill="url(#expressive-glass)" stroke="#e3e3e3" strokeOpacity=".82" strokeWidth="1.3" />
    </svg>
    <div className="avatar-rim" aria-hidden="true" />
    <div className="avatar-crop"><PortraitPicture name="profile-avatar" className="avatar" width={1254} height={1254} alt="Монохромный манга-аватар Shikami"/></div>
    <svg className="avatar-inlay" viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <linearGradient id="photo-glint" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#fff" stopOpacity=".91" />
          <stop offset=".48" stopColor="#fff" stopOpacity=".16" />
          <stop offset="1" stopColor="#fff" stopOpacity=".72" />
        </linearGradient>
        <linearGradient id="photo-layer-glass" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#eee" stopOpacity=".72" />
          <stop offset=".36" stopColor="#555" stopOpacity=".43" />
          <stop offset=".68" stopColor="#b0b0b0" stopOpacity=".67" />
          <stop offset="1" stopColor="#eee" stopOpacity=".77" />
        </linearGradient>
        <mask id="photo-veil-hole" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100">
          <rect width="100" height="100" fill="#fff" />
          <circle cx="50" cy="50" r="40" fill="#000" />
        </mask>
      </defs>
      <path className="photo-mask-outline" d="M 50.00000 1.00000 C 57.28333 1.00000 64.77746 8.07136 71.85000 12.15469 C 78.92254 16.23802 88.79358 19.19245 92.43524 25.50000 C 96.07691 31.80755 93.70000 41.83333 93.70000 50.00000 C 93.70000 58.16667 96.07691 68.19245 92.43524 74.50000 C 88.79358 80.80755 78.92254 83.76198 71.85000 87.84531 C 64.77746 91.92864 57.28333 99.00000 50.00000 99.00000 C 42.71667 99.00000 35.22254 91.92864 28.15000 87.84531 C 21.07746 83.76198 11.20642 80.80755 7.56476 74.50000 C 3.92309 68.19245 6.30000 58.16667 6.30000 50.00000 C 6.30000 41.83333 3.92309 31.80755 7.56476 25.50000 C 11.20642 19.19245 21.07746 16.23802 28.15000 12.15469 C 35.22254 8.07136 42.71667 1.00000 50.00000 1.00000 Z" fill="url(#photo-layer-glass)" stroke="url(#photo-glint)" strokeWidth=".9" mask="url(#photo-veil-hole)" />
    </svg>
    <span className="avatar-orb" aria-hidden="true" />
  </div>
</div>
);}
export function Hero(){return (
  <section id="home" className="hero" aria-labelledby="hero-name">
  <HeroStage />
  <div className="hero-content wrap">
    <div className="eyebrow hero-label"><span className="signal-dot" /> ЛИЧНОЕ ПОРТФОЛИО <span className="label-line" /> 01</div>
    <Portrait />
    <h1 id="hero-name">Shikami<span>.</span></h1>
    <p className="hero-subtitle">Закрой глаза и позволь каплям дождя вылечить твое сердце.</p>
    <div className="social-links" aria-label="Социальные ссылки">
      <a className="button glass" href="https://github.com/Sh1kami"><svg className="social-icon" aria-hidden="true"><use href="#icon-github" /></svg> GitHub <svg className="button-arrow" aria-hidden="true"><use href="#icon-up-right" /></svg></a>
      <a className="button glass" href="https://t.me/Sh1kami"><svg className="social-icon" aria-hidden="true"><use href="#icon-telegram" /></svg> Telegram <svg className="button-arrow" aria-hidden="true"><use href="#icon-up-right" /></svg></a>
    </div>
    <a className="scroll-link" href="#projects">
      <span>ИЗБРАННЫЕ ПРОЕКТЫ</span>
      <span className="scroll-disc"><svg aria-hidden="true"><use href="#icon-down" /></svg></span>
    </a>
  </div>
  <div className="hero-coordinate left-coordinate" aria-hidden="true"><span /> PROFILE.NFO / 01</div>
  <div className="hero-coordinate right-coordinate" aria-hidden="true">SH1KAMI / INTERFACE <span /></div>
</section>
);}
