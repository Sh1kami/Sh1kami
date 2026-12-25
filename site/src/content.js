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
// Exact public Spotify catalog IDs verified through metadata/oEmbed only.
// No uploaded or otherwise copied music files are used.
export const tracks=[
  {
    "title": "Catharsis",
    "artist": "Aether",
    "spotifyId": "0MC6LfBcq3EgLMThwvpZHj"
  },
  {
    "title": "Closer",
    "artist": "Nuages",
    "spotifyId": "227lI6VAHCh3wO0miqje7t"
  },
  {
    "title": "Heptapod B",
    "artist": "Jóhann Jóhannsson",
    "spotifyId": "0nRdnxsdmiN5XESagITLS0"
  },
  {
    "title": "Path 5 (delta)",
    "artist": "Grace Davidson & Max Richter",
    "spotifyId": "5AMfXWOMR5230Mh4ugh4oi"
  },
  {
    "title": "Life Letters",
    "artist": "Never Get Used To People",
    "spotifyId": "29VdNzgJIxzlIDkIYjFQqS"
  },
  {
    "title": "Song / Echo",
    "artist": "Grace Davidson & Max Richter",
    "spotifyId": "6RUlJmuQnXz5KjIeaQ9x8p"
  }
];
// Vite's same-origin public asset paths work on GitHub Pages and local preview.
export const asset=name=>`${import.meta.env.BASE_URL}assets/${name}`;

// Published contact must be explicitly confirmed by the owner.
export const contactEmail=null;
