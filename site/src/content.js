// Public content is deliberately separate from layout and effects.
// Add projects/games/tracks here, not in the Canvas renderer. SakuraFlow
// remains a teaser (no invented details or outbound links).
export const navigation=[{"href": "#projects", "label": "Проекты"}, {"href": "#interests", "label": "Хобби"}, {"href": "#about", "label": "Обо мне"}, {"href": "#contact", "label": "Связь"}];
export const projects=[
  {
    "name": "NEXORA",
    "key": "nexora",
    "teaser": false,
    "kicker": "НАСТОЛЬНОЕ ПРИЛОЖЕНИЕ",
    "description": "Финансовый помощник для Majestic RP: баланс, цели, учёт доходов и расходов, история и аналитика.",
    "tags": [
      "Rust",
      "Tauri",
      "Svelte"
    ],
    "primary": {
      "href": "https://sh1kami.github.io/NEXORA/",
      "label": "Сайт проекта"
    },
    "code": {
      "href": "https://github.com/Sh1kami/NEXORA",
      "label": "Код",
      "ariaLabel": "Исходный код NEXORA на GitHub"
    }
  },
  {
    "name": "VEXORA",
    "key": "vexora",
    "teaser": false,
    "kicker": "НАСТОЛЬНОЕ ПРИЛОЖЕНИЕ",
    "description": "Локальная рыночная аналитика Majestic RP: избранные товары, импорт наблюдений, сравнение цен и виртуальный портфель.",
    "tags": [
      "Python",
      "FastAPI",
      "Svelte"
    ],
    "primary": {
      "href": "https://github.com/Sh1kami/VEXORA/releases",
      "label": "Релизы"
    },
    "code": {
      "href": "https://github.com/Sh1kami/VEXORA",
      "label": "Код",
      "ariaLabel": "Исходный код VEXORA на GitHub"
    }
  },
  {
    "name": "SakuraFlow",
    "key": "sakuraflow",
    "teaser": true,
    "kicker": "ПОКА БЕЗ ПОДРОБНОСТЕЙ",
    "description": "Но об этом мы поговорим позже…"
  }
];
export const games=[
  {
    "key": "minecraft",
    "name": "Minecraft",
    "description": "Песочница, строительство и исследование.",
    "kicker": "ИГРЫ"
  },
  {
    "key": "gta",
    "name": "GTA V / Majestic RP",
    "description": "Город, ролевая жизнь и большие открытые пространства.",
    "kicker": "ИГРЫ"
  },
  {
    "key": "warframe",
    "name": "Warframe",
    "description": "Космос, динамика и фантастические миры.",
    "kicker": "ИГРЫ"
  }
];
// Official exact recordings. Three artist-published Bandcamp tracks have
// full-duration streaming metadata and explicit public embedded players.
// The remaining tracks have official links only, never a substitute recording.
export const tracks=[
  {title:'Catharsis',artist:'Aether',href:'https://aetheraudio.bandcamp.com/track/catharsis',bandcampId:'1965588240'},
  {title:'Closer',artist:'Nuages',href:'https://nuagesmusic.bandcamp.com/track/closer',bandcampId:'461284719'},
  {title:'Heptapod B',artist:'Jóhann Jóhannsson',href:'https://johannjohannsson.bandcamp.com/track/heptapod-b',bandcampId:'3268007704'},
  {title:'Path 5 (delta)',artist:'Grace Davidson & Max Richter',href:'https://www.deutschegrammophon.com/en/artists/max-richter/videos/path-5-delta-370313'},
  {title:'Life Letters',artist:'Never Get Used To People',href:'https://music.youtube.com/watch?v=ZEfTNcM-HY0'},
  {title:'Song / Echo',artist:'Grace Davidson & Max Richter',href:'https://music.youtube.com/watch?v=ZsUOr3Anubw'}
];
// Vite's same-origin public asset paths work on GitHub Pages and local preview.
export const asset=name=>`${import.meta.env.BASE_URL}assets/${name}`;

// Published contact must be explicitly confirmed by the owner.
export const contactEmail=null;
