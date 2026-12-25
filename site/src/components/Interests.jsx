import React from 'react';
import {games,tracks} from '../content.js';
import {musicSource} from '../music-source.js';

export function MinecraftArtwork(){return (
  <div className="interest-visual minecraft-visual" aria-hidden="true">
  <span className="interest-index">01 / WORLD</span>
  <div className="interest-grid" />
  <svg viewBox="0 0 240 140" className="interest-art" fill="none">
    <ellipse cx="120" cy="114" rx="68" ry="17" stroke="#666" strokeOpacity=".48" />
    <g className="game-core">
      <path d="m120 16 57 30v60l-57 30-57-30V46Z" fill="#171717" stroke="#aaa" strokeWidth="1.25" strokeLinejoin="round" />
      <path d="m120 16 57 30-57 30-57-30Z" fill="#4b4b4b" stroke="#bebebe" strokeLinejoin="round" />
      <path d="m120 76 57-30v60l-57 30Z" fill="#2b2b2b" stroke="#777" />
      <path d="M120 76v60M63 66l57 30 57-30M63 86l57 30 57-30M82 36l57 30v60M101 26l57 30v60M101 56v70M82 56v60M63 46l57 30 57-30" stroke="#999" strokeOpacity=".43" />
      <path d="m120 16 19 10-19 10-19-10Z" fill="#999" />
      <path d="m139 26 19 10-19 10-19-10Z" fill="#686868" />
      <path d="m82 36 19-10 19 10-19 10Z" fill="#858585" />
      <path d="m120 36 19 10-19 10-19-10Z" fill="#222" />
      <path d="m139 46 19-10 19 10-19 10Z" fill="#787878" />
      <path d="m82 56 19-10 19 10-19 10Z" fill="#888" />
    </g>
    <path d="M34 39h15m-7-7v14M195 91h11m-5-5v10" stroke="#ccc" strokeWidth="1.1" strokeLinecap="round" />
  </svg>
</div>
);}
export function GtaArtwork(){return (
  <div className="interest-visual gta-visual" aria-hidden="true">
  <span className="interest-index">02 / CITY</span>
  <div className="interest-grid" />
  <svg viewBox="0 0 240 140" className="interest-art" fill="none">
    <g stroke="#777" strokeOpacity=".7">
      <path d="M21 78h198M35 78V52h22v26M65 78V38h20v40M95 78V25h32v53M137 78V45h25v33M172 78V35h19v43M199 78V58h17v20" />
      <path d="M99 32h24M99 40h24M99 48h24M99 56h24M99 64h24M69 46h12m-12 9h12m55 0h20m20-12h11m-11 9h11" strokeOpacity=".42" />
    </g>
    <path d="M111 78 40 140M129 78l71 62M120 83v10m0 10v11m0 12v14" stroke="#ddd" strokeWidth="1.5" strokeLinecap="round" />
    <g className="game-core">
      <path d="m76 112 10-18 22-6h26l20 7 11 17-4 8H80Z" fill="#313131" stroke="#c5c5c5" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="m99 94 11-4h23l11 5 5 11-58-1Z" fill="#777" stroke="#b0b0b0" />
      <path d="M82 112h19m39 0h19" stroke="#e0e0e0" strokeWidth="3" strokeLinecap="round" />
      <path d="M96 120v4m48-4v4M109 114h23" stroke="#777" strokeWidth="4" strokeLinecap="round" />
    </g>
    <path d="M20 92h38m124 0h42" stroke="#b0b0b0" strokeOpacity=".35" />
  </svg>
</div>
);}
export function WarframeArtwork(){return (
  <div className="interest-visual warframe-visual" aria-hidden="true">
  <span className="interest-index">03 / SPACE</span>
  <div className="interest-grid" />
  <svg viewBox="0 0 240 140" className="interest-art" fill="none">
    <path d="M37 37V23h22M203 37V23h-22M37 103v14h22M203 103v14h-22M40 71h160M120 13v114" stroke="#8e8e8e" strokeOpacity=".36" strokeDasharray="3 5" />
    <g className="game-core">
      <path d="m120 8 34 31-9 35-25 52-25-52-9-35Z" fill="#222" stroke="#aaa" strokeWidth="1.5" />
      <path d="m120 8-16 49 16 69 16-69Z" fill="#484848" stroke="#c0c0c0" />
      <path d="m86 39 18 18 16 69-25-52Zm68 0-18 18-16 69 25-52Z" fill="#101010" stroke="#777" />
      <path d="m120 30 8 28-8 30-8-30Z" fill="#ececec" stroke="#f5f5f5" />
      <path d="m86 39 18 18m50-18-18 18m-17 35v35" stroke="#f0f0f0" strokeOpacity=".5" />
    </g>
    <path d="M30 38h14m-7-7v14M192 103h14m-7-7v14" stroke="#ccc" strokeWidth="1.2" strokeLinecap="round" />
  </svg>
</div>
);}

const artworks={minecraft:MinecraftArtwork,gta:GtaArtwork,warframe:WarframeArtwork};
function GameCard({game}){
  const Artwork=artworks[game.key];
  return <article className="interest-card glass reveal" data-tilt="">
    <Artwork/>
    <div className="interest-copy"><div className="project-kicker"><span className="tiny-dot"/> {game.kicker}</div><h3>{game.name}</h3><p>{game.description}</p></div>
  </article>;
}
function TrackCard({track}){
  const source=musicSource(track);
  if(!source)return <li><span className="track-title">{track.title}</span><span className="track-artist">{track.artist}</span></li>;
  const inline=Boolean(source.bandcampId);
  return <li><a className="track-link" href={source.href} data-bandcamp-id={source.bandcampId||undefined} data-active="false"
    aria-label={`${inline?'Открыть плеер Bandcamp':'Официальная ссылка'}: ${track.title} — ${track.artist}`}>
    <span className="track-action" aria-hidden="true">
      {inline?<svg viewBox="0 0 20 20"><path d="M7 4.5 15 10 7 15.5Z" fill="currentColor"/></svg>:<svg viewBox="0 0 20 20" fill="none"><path d="M6 14 14 6m-6 0h6v6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>}
    </span>
    <span className="track-meta"><span className="track-title">{track.title}</span><span className="track-artist">{track.artist}</span>
      <span className="track-label">{inline?'Bandcamp · плеер':'Официальная ссылка ↗'}</span></span>
  </a></li>;
}
export function MusicPanel(){return (
  <div className="music-panel glass reveal" aria-labelledby="music-title">
    <div className="music-art">
      <div className="music-disc" aria-hidden="true"><span/><span/><span/><span/><i/></div>
      <div className="now-playing">
        <span className="now-kicker">/ ВЫБРАНО</span>
        <strong data-now-title="">Выбери трек</strong>
        <span data-now-artist="">Избранная музыкальная коллекция</span>
      </div>
    </div>
    <div className="music-details">
      <div className="eyebrow"><span className="signal-dot" /> / МУЗЫКА</div>
      <h3 id="music-title">Мой вайб<span>.</span></h3>
      <div id="music-preferences">
        <p>Несколько треков из моей музыкальной коллекции.</p>
        <ul className="music-list" aria-label="Избранные треки">{tracks.map(track=><TrackCard key={track.title} track={track}/>)}</ul>
        <p className="music-note">Три записи доступны в официальном плеере Bandcamp: сервис разрешает несколько полных прослушиваний, затем может предложить купить. Остальные — официальные ссылки, так как открытый полноформатный плеер не подтверждён.</p>
        <p className="music-note player-status" data-player-status="" role="status" aria-live="polite">Выбери карточку с плеером Bandcamp.</p>
      </div>
      <noscript><p className="music-note">Без JavaScript карточки открывают официальные страницы записей.</p></noscript>
    </div>
    <section id="music-player-inline" className="bandcamp-inline" aria-labelledby="bandcamp-inline-title" hidden>
      <div className="bandcamp-inline-head">
        <strong id="bandcamp-inline-title">Слушать в Bandcamp</strong>
        <button type="button" className="music-player-close" data-player-close="" aria-label="Закрыть плеер">×</button>
      </div>
      <div className="bandcamp-player-mount" data-player-mount=""></div>
      <a className="music-player-external" data-player-link="" href="https://bandcamp.com/">Открыть в Bandcamp ↗</a>
    </section>
  </div>
);}
export function Interests(){return (
  <section id="interests" className="section interests-section wrap" aria-labelledby="interests-title">
  <div className="section-heading reveal">
    <div>
      <div className="eyebrow"><span className="section-count">03</span> / ИНТЕРЕСЫ</div>
      <h2 id="interests-title">Вне кода<span>.</span></h2>
    </div>
    <p>Игровые миры и музыка — другая сторона моего цифрового пространства.</p>
  </div>
  <div className="interests-grid">{games.map(game=><GameCard key={game.key} game={game}/>)}</div>
  <MusicPanel />
</section>
);}
