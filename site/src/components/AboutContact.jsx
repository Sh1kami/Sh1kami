import React from 'react';
import {contactEmail} from '../content.js';

export function About(){return (
  <section id="about" className="section about-section wrap" aria-labelledby="about-title"><div className="about-panel glass reveal">
    <div className="about-decoration" aria-hidden="true">
      <div className="about-hud-grid" />
      <span className="about-hud-label">[ PROFILE / 04 ]</span>
    </div>
    <div className="about-main">
      <div className="eyebrow"><span className="section-count">04</span> / ОБО МНЕ</div>
      <h2 id="about-title">Люблю, когда<br />код <em>обретает форму<span>.</span></em></h2>
      <p>Я Shikami. Здесь собраны мои приложения, веб-проекты и эксперименты с интерфейсами. Мне нравится соединять полезную функциональность с чистым визуальным дизайном.</p>
    </div>
    <div className="about-details">
      <span className="about-marker" aria-hidden="true"><svg><use href="#icon-mark" /></svg></span>
      <div>
        <span className="detail-label">НАПРАВЛЕНИЯ</span>
        <ul className="focus-list">
          <li>Настольные приложения</li>
          <li>Веб-разработка</li>
          <li>Интерфейсы и визуальный дизайн</li>
        </ul>
      </div>
      <a className="text-link" href="https://github.com/Sh1kami">Мой GitHub <svg aria-hidden="true"><use href="#icon-up-right" /></svg></a>
    </div>
  </div></section>
);}
export function Contact(){return (
  <section id="contact" className="section contact-section wrap reveal" aria-labelledby="contact-title">
  <div className="contact-halo" aria-hidden="true" />
  <div className="eyebrow"><span className="section-count">05</span> / КОНТАКТЫ</div>
  <h2 id="contact-title">На связи<span>.</span></h2>
  <p>Обсудить проекты, поделиться идеей или просто познакомиться.</p>
  <div className="contact-links">
    <a href="https://t.me/Sh1kami" className="button white-button"><svg className="social-icon" aria-hidden="true"><use href="#icon-telegram" /></svg> Написать в Telegram <svg className="button-arrow" aria-hidden="true"><use href="#icon-up-right" /></svg></a>
    <a href="https://github.com/Sh1kami" className="button glass"><svg className="social-icon" aria-hidden="true"><use href="#icon-github" /></svg> GitHub <svg className="button-arrow" aria-hidden="true"><use href="#icon-up-right" /></svg></a>
    {contactEmail&&<a className="button glass" href={'mailto:'+contactEmail}>
      <svg className="social-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6" strokeLinecap="round" strokeLinejoin="round"/></svg> Email <svg className="button-arrow" aria-hidden="true"><use href="#icon-up-right"/></svg>
    </a>}
  </div>
</section>
);}
