import React from 'react';
import {projects,previewProjects,asset} from '../content.js';

export function NexoraArtwork(){return (
  <div className="project-visual nexora-visual" aria-hidden="true">
  <span className="visual-label">DESKTOP / FINANCE</span>
  <span className="visual-index">01</span>
  <div className="visual-grid" />
  <div className="nexora-diagram nd-one" />
  <div className="nexora-diagram nd-two" />
  <div className="project-emblem nexora-emblem"><svg viewBox="0 0 140 140"><path d="M38 104V36l64 68V36M38 70h64" fill="none" stroke="currentColor" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" /></svg></div>
  <div className="visual-caption">EVERY STEP COUNTS.</div>
</div>
);}
export function VexoraArtwork(){return (
  <div className="project-visual vexora-visual" aria-hidden="true">
  <span className="visual-label">DESKTOP / ANALYTICS</span>
  <span className="visual-index">02</span>
  <div className="visual-grid" />
  <div className="vexora-frame vf-one" />
  <div className="vexora-frame vf-two" />
  <div className="vexora-frame vf-three" />
  <div className="project-emblem vexora-emblem"><svg viewBox="0 0 140 140"><path d="m35 39 35 66 35-66M54 39l16 30 16-30" fill="none" stroke="currentColor" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" /></svg></div>
  <div className="visual-caption">DATA. VALUE. INSIGHT.</div>
</div>
);}
export function SakuraArtwork(){return (
  <div className="project-visual sakura-visual" aria-hidden="true">
  <span className="visual-label">[ UNREVEALED ]</span>
  <span className="visual-index">03</span>
  <div className="visual-grid" />
  <div className="sakura-halo" />
  <div className="sakura-brackets" />
  <div className="sakura-flower"><svg viewBox="0 0 100 100" fill="currentColor">
      <g transform="rotate(0 50 50)"><path d="M50 49C39 40 36 26 43 15c4-6 9-7 12-2 5-4 11 0 12 8 2 13-7 23-17 28Z" /></g>
      <g transform="rotate(72 50 50)"><path d="M50 49C39 40 36 26 43 15c4-6 9-7 12-2 5-4 11 0 12 8 2 13-7 23-17 28Z" /></g>
      <g transform="rotate(144 50 50)"><path d="M50 49C39 40 36 26 43 15c4-6 9-7 12-2 5-4 11 0 12 8 2 13-7 23-17 28Z" /></g>
      <g transform="rotate(216 50 50)"><path d="M50 49C39 40 36 26 43 15c4-6 9-7 12-2 5-4 11 0 12 8 2 13-7 23-17 28Z" /></g>
      <g transform="rotate(288 50 50)"><path d="M50 49C39 40 36 26 43 15c4-6 9-7 12-2 5-4 11 0 12 8 2 13-7 23-17 28Z" /></g>
      <circle cx="50" cy="50" r="5.4" fill="#f5f5f5" />
      <circle cx="50" cy="50" r="2.7" fill="#999" />
    </svg></div>
  <i className="sakura-fleck fleck-1" aria-hidden="true" />
  <i className="sakura-fleck fleck-2" aria-hidden="true" />
  <i className="sakura-fleck fleck-3" aria-hidden="true" />
  <i className="sakura-fleck fleck-4" aria-hidden="true" />
  <i className="sakura-fleck fleck-5" aria-hidden="true" />
  <i className="sakura-fleck fleck-6" aria-hidden="true" />
  <div className="visual-caption">…</div>
</div>
);}

const artworks={nexora:NexoraArtwork,vexora:VexoraArtwork,sakuraflow:SakuraArtwork};
function ProjectContent({project}){return (
  <div className="card-content">
  <div className="project-kicker"><span className="tiny-dot" /> {' '+project.kicker}</div>
  <h3>{project.name}</h3>
  <p>{project.description}</p>
  <ul className="tags" aria-label={`Технологии ${project.name}`}>{project.tags.map(tag=><li key={tag}>{tag}</li>)}</ul>
  <div className="card-actions">
    <a className="primary-link" href={project.primary.href}>{project.primary.label} <svg aria-hidden="true"><use href="#icon-up-right" /></svg></a>
    <a className="secondary-link" href={project.code.href} aria-label={project.code.ariaLabel}><svg aria-hidden="true"><use href="#icon-github" /></svg> {project.code.label}</a>
  </div>
</div>
);}
function TeaserContent({project}){return (
  <div className="card-content sakura-content">
  <div className="project-kicker"><span className="tiny-dot" /> {' '+project.kicker}</div>
  <h3>{project.name}</h3>
  <p>{project.description}</p>
  <div className="teaser-rule" aria-hidden="true">
    <span />
    <span>···</span>
    <span />
  </div>
</div>
);}

function ProjectSlide({project}){
  const Artwork=artworks[project.key];
  return <div className={project.teaser?'carousel-slide teaser-slide':'carousel-slide'} data-name={project.name}>
    <div className="carousel-face"><article className="project-card glass">
      <Artwork />
      {project.teaser?<TeaserContent project={project}/>:<ProjectContent project={project}/>}
    </article>
      <button type="button" className="carousel-side-select" aria-label={`Переместить ${project.name} в центр`} hidden />
    </div>
  </div>;
}
function ProjectCarousel(){return (
  <div className="project-carousel" id="project-carousel">
  <div className="carousel-heading" hidden>
    <span><span className="signal-dot" /> 3D ГАЛЕРЕЯ</span>
    <span>← / → {" "} ЛИСТАЙТЕ КАРТОЧКИ</span>
  </div>
  <div className="carousel-viewport">
    <div className="carousel-space" aria-hidden="true">
      <div className="carousel-guide cg-one" />
      <div className="carousel-guide cg-two" />
      <div className="carousel-guide cg-three" />
      <div className="carousel-gridline" />
      <span className="carousel-diagnostic cd-left">[ 01 — 03 ]</span>
      <span className="carousel-diagnostic cd-right">3D / VIEW</span>
    </div>
    <div className="carousel-track"><div className="carousel-rig">{projects.map(project=><ProjectSlide key={project.name} project={project}/>)}</div></div>
  </div>
  <div className="carousel-controls" hidden>
    <button className="orbit-button orbit-prev glass" type="button" aria-label="Предыдущий проект"><svg aria-hidden="true"><use href="#icon-left" /></svg></button>
    <div className="carousel-meta">
      <div className="carousel-index">
        <span className="carousel-number">01</span>
        <span className="index-slash">/</span>
        <span>{String(projects.length).padStart(2,"0")}</span>
      </div>
      <p className="carousel-status" role="status" aria-live="polite" aria-atomic="true">{`${projects[0].name} — 1 из ${projects.length}`}</p>
      <div className="carousel-dots" aria-label="Выбор проекта">{projects.map((project,index)=><button key={project.name} type="button" className="carousel-dot" data-to={index} aria-label={`Показать ${project.name}`} aria-current={index===0?"true":undefined}/>)}</div>
    </div>
    <button className="orbit-button orbit-next glass" type="button" aria-label="Следующий проект"><svg aria-hidden="true"><use href="#icon-right" /></svg></button>
  </div>
</div>
);}
function PreviewProjects(){return (
  <section className="preview-projects" aria-labelledby="preview-projects-title">
    <div className="section-heading preview-project-heading"><div><div className="eyebrow"> / В РАЗРАБОТКЕ</div><h2 id="preview-projects-title">Новые проекты<span>.</span></h2></div>
      <p>Исходники и ранние прототипы. Готовых дистрибутивов пока нет.</p>
    </div>
    <div className="featured-grid preview-project-grid">
      {previewProjects.map(project=><article className="project-card glass preview-project-card" key={project.key} data-preview-project={project.key}>
        <div className="project-visual preview-project-visual" aria-hidden="true">
          <span className="visual-label">{project.kicker}</span>
          <span className="visual-index">WIP</span>
          <img className="preview-project-art" src={asset(project.art)} alt="" width={project.artWidth} height={project.artHeight} loading="lazy" decoding="async" />
          <div className="visual-caption">DESIGN ART / SOURCE PREVIEW</div>
        </div>
        <div className="card-content">
          <div className="project-kicker"><span className="tiny-dot" /> {' '+project.kicker}</div>
          <h3>{project.name}</h3>
          <p>{project.description}</p>
          <ul className="tags" aria-label={`Технологии ${project.name}`}>{project.tags.map(tag=><li key={tag}>{tag}</li>)}</ul>
          <div className="card-actions"><a className="primary-link" href={project.site} aria-label={`Сайт ${project.name}`}>Сайт проекта <svg aria-hidden="true"><use href="#icon-up-right" /></svg></a><a className="secondary-link" href={project.repo} aria-label={`Исходники ${project.name} на GitHub`}><svg aria-hidden="true"><use href="#icon-github" /></svg> Код</a></div>
        </div>
      </article>)}
    </div>
  </section>
);}
export function Projects(){return (
  <section id="projects" className="section projects-section wrap" aria-labelledby="projects-title">
  <div className="section-heading reveal">
    <div>
      <div className="eyebrow"><span className="section-count">02</span> / ПРОЕКТЫ</div>
      <h2 id="projects-title">Избранные<br />работы<span>.</span></h2>
    </div>
    <p>То, над чем я работаю: от настольных инструментов до веб-приложений. Исходный код и подробности доступны на GitHub.</p>
  </div>
  <ProjectCarousel />
  <PreviewProjects />
  <div className="all-projects reveal"><a className="button glass" href="https://github.com/Sh1kami?tab=repositories"><svg className="social-icon" aria-hidden="true"><use href="#icon-github" /></svg> Все репозитории <svg className="button-arrow" aria-hidden="true"><use href="#icon-up-right" /></svg></a></div>
</section>
);}
