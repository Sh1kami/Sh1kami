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
// Public source previews and verified project websites; no installer or download promise.
// Local card WebP derivatives of the owner-authorized generated illustrations from the projects' public Pages: Lumi hero, Yume sunset, Miora hero. The composition is preserved; these are promotional art, not UI screenshots.
export const previewProjects=[
  {key:'lumi',name:'Lumi',art:'project-lumi.webp',artWidth:768,artHeight:512,kicker:'ЛАУНЧЕР / MINECRAFT',description:'Проект лаунчера Minecraft: библиотека сборок, настройки Java и оформление. Пока исходники и дизайн-превью, не готовый лаунчер.',tags:['Minecraft','Прототип'],site:'https://sh1kami.github.io/Lumi/',repo:'https://github.com/Sh1kami/Lumi'},
  {key:'yume',name:'Yume Browser',art:'project-yume.webp',artWidth:768,artHeight:432,kicker:'БРАУЗЕР / GECKO',description:'Проект отдельного браузера на Gecko с собственным оформлением. Пока исходники и дизайн-превью; нативный браузер не собран.',tags:['Gecko','Дизайн-превью'],site:'https://sh1kami.github.io/Yume-Browser/',repo:'https://github.com/Sh1kami/Yume-Browser'},
  {key:'miora',name:'Miora',art:'project-miora.webp',artWidth:768,artHeight:768,kicker:'ИГРОВАЯ БИБЛИОТЕКА',description:'Единый игровой лаунчер: локальная библиотека и импорт метаданных. Пока локальный прототип, без готового Windows-установщика.',tags:['Python','SQLite','Прототип'],site:'https://sh1kami.github.io/Miora/',repo:'https://github.com/Sh1kami/Miora'},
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
// Official exact Topic recordings verified through YouTube oEmbed metadata.
export const tracks=[
  {title:'Catharsis',artist:'Aether',href:'https://music.youtube.com/watch?v=xGGtN5XMOiI',youtubeId:'xGGtN5XMOiI'},
  {title:'Closer',artist:'Nuages',href:'https://music.youtube.com/watch?v=Fds3Z7TBjlQ',youtubeId:'Fds3Z7TBjlQ'},
  {title:'Heptapod B',artist:'Jóhann Jóhannsson',href:'https://music.youtube.com/watch?v=KzaqrQuwr1k',youtubeId:'KzaqrQuwr1k'},
  {title:'Path 5 (delta)',artist:'Grace Davidson & Max Richter',href:'https://music.youtube.com/watch?v=PjJQD7m1IEg',youtubeId:'PjJQD7m1IEg'},
  {title:'Life Letters',artist:'Never Get Used To People',href:'https://music.youtube.com/watch?v=ZEfTNcM-HY0',youtubeId:'ZEfTNcM-HY0'},
  {title:'Song / Echo',artist:'Grace Davidson & Max Richter',href:'https://music.youtube.com/watch?v=ZsUOr3Anubw',youtubeId:'ZsUOr3Anubw'}
];
// Vite's same-origin public asset paths work on GitHub Pages and local preview.
export const asset=name=>`${import.meta.env.BASE_URL}assets/${name}`;

// Published contact must be explicitly confirmed by the owner.
export const contactEmail=null;
