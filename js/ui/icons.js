// Ícones de traço, desenhados numa grade de 24 px.
const PATHS = {
  bell: 'M6 16v-5a6 6 0 0 1 12 0v5l2 2H4z M10 21h4',
  cart: 'M3 4h2l2.4 11h10.2L20 8H6.2 M9 20h.01 M17 20h.01',
  weight: 'M6 7v10 M18 7v10 M3 10v4 M21 10v4 M6 12h12',
  cake: 'M4 20h16v-8H4z M4 15.5c2.7 1.6 5.3 1.6 8 0s5.3-1.6 8 0 M12 12V8 M12 4.5v.5',
  book: 'M5 19V5a2 2 0 0 1 2-2h12v15H7a2 2 0 0 0-2 2 2 2 0 0 0 2 2h12',
  box: 'M3 7.5l9-4.5 9 4.5v9L12 21l-9-4.5z M3 7.5l9 4.5 9-4.5 M12 12v9',
  phone: 'M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 5a2 2 0 0 1 2-2',
  people: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7 M2.5 20a6.5 6.5 0 0 1 13 0 M16 4.3a3.5 3.5 0 0 1 0 6.4 M21.5 20a6.5 6.5 0 0 0-4-6',
  check: 'M4 12.5l5 5L20 6.5',
  chat: 'M4 5h16v11H9l-5 4z',
  gift: 'M4 11h16v9H4z M3 7h18v4H3z M12 7v13 M12 7C10 3 6 3.5 7 6.5 M12 7c2-4 6-3.5 5-.5',
  heart: 'M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z',
  walk: 'M13 5.5a1.5 1.5 0 1 0 0-.01 M9 21l2.5-6.5 3 3V21 M11.5 14.5L11 9l3.5-.5 2 3.5 2 1 M11 9l-3 2.5V15',
  coffee: 'M4 9h12v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z M16 11h1.5a2.5 2.5 0 0 1 0 5H16 M8 3.5v2.5 M12 3.5v2.5',
  laptop: 'M5 5h14v10H5z M2 19h20',
  study: 'M2 9l10-5 10 5-10 5z M6 11v5c3.3 2.3 8.7 2.3 12 0v-5 M22 9v5',
  leaf: 'M5 19C5 9.5 11 5 20 4c-1 9.5-5.5 15-15 15z M5 19l8-8',
  car: 'M4 16v-4l2-5h12l2 5v4z M4 16v3h3v-3 M17 16v3h3v-3 M7.5 12.5h.01 M16.5 12.5h.01',
  home: 'M4 11l8-7 8 7v9H4z M10 20v-5h4v5',
  run: 'M14 5a1.5 1.5 0 1 0 0-.01 M6 20l4-5 3 2 1-4 3 2 M9 9l3-1 2 2 3 1',
  money: 'M3 7h18v10H3z M12 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5 M6 10v4 M18 10v4',
  music: 'M9 18V5l11-2v13 M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0 M20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',
  nosmoke: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18 M5.6 5.6l12.8 12.8 M6.5 12h7 M15.5 12h2',
  noalc: 'M8 3h8l-1 7a3 3 0 0 1-6 0z M12 13v7 M9 20h6 M4 4l16 16',
  zen: 'M12 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4 M12 9v5 M5 18c2.5-1 4.5-4 7-4s4.5 3 7 4 M4 21h16',
  flame: 'M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-3.5 2-5 1 1.5 1.5 2.5 2.5 2.5C12.5 8.5 11 6 12 3z',
  sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M12 2v2 M12 20v2 M4.9 4.9l1.4 1.4 M17.7 17.7l1.4 1.4 M2 12h2 M20 12h2 M4.9 19.1l1.4-1.4 M17.7 6.3l1.4-1.4',
  moon: 'M20 14.5A8 8 0 1 1 9.5 4 6.5 6.5 0 0 0 20 14.5z',
  close: 'M6 6l12 12M18 6L6 18',
  plus: 'M12 5v14M5 12h14',
  down: 'M6 9l6 6 6-6',
  copy: 'M9 9h11v11H9z M5 15H4V4h11v1',
  prev: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
};
/** Ícones e cores que a pessoa pode escolher. */
export const ICON_CHOICES = ['check', 'nosmoke', 'noalc', 'zen', 'bell', 'study', 'book', 'laptop', 'people', 'chat', 'phone', 'cart', 'home', 'leaf', 'car', 'weight', 'run', 'walk', 'coffee', 'cake', 'gift', 'heart', 'money', 'music', 'box', 'star'];
export const COLOR_CHOICES = ['#3f5623', '#557234', '#4ea56b', '#2e7d5b', '#7f9c74', '#8fa83a', '#8b446a', '#51aaf2', '#d64545', '#d9a400'];

export const icon = name => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${PATHS[name] || PATHS.check}"/></svg>`;
