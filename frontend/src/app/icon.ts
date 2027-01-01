import { Component, input } from '@angular/core';
const paths = {
  back: 'M20 12H4m7-7-7 7 7 7',
  right: 'M4 12h16m-7-7 7 7-7 7',
  arrow: 'm9 6 6 6-6 6',
  left: 'm15 6-6 6 6 6',
  down: 'm6 9 6 6 6-6',
  up: 'm6 15 6-6 6 6',
  add: 'M4 12h16M12 4v16',
  close: 'm6 6 12 12M6 18 18 6',
  check: 'M4 12l5 5L20 6',
  tick: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M7 12l3 3 7-7',
  camera: 'M3 7h4l2-3h6l2 3h4v13H3z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  car: 'M3 17v-6l3-7h12l3 7v6H3Zm0-6h18M6 14h2m8 0h2M5 17v3m14-3v3',
  id: 'M2 5h20v14H2zM10 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0M5 16q3-5 6 0m3-6h5m-5 4h3',
  engine: 'M10 4h6m-3 0v3M2 10v6m0-3h3V8h3l2-1h6l2 3v2h2V9h2v9h-2v-3h-2v4H9l-3-3H5v-3',
  upload: 'M12 16V3L6 9m6-6 6 6M4 15v5h16v-5',
  fuel: 'M4 21V3h10v18M2 21h14M4 10h10m0 3h2q2 0 2 2v2a2 2 0 0 0 4 0V8l-4-4',
  wrench: 'M14 5a5 5 0 0 0-5 8L3 19l2 2 6-6a5 5 0 0 0 8-5l-3 3-4-4 4-4z',
  map: 'm3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2ZM9 3v16m6-14v16',
  news: 'M5 20a2 2 0 0 1-2-2V5h14v13a2 2 0 0 0 4 0V9h-4M5 20h14M7 9h6m-6 4h6m-6 3h3',
  person: 'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21v-2a6 6 0 0 1 6-5h4a6 6 0 0 1 6 5v2',
  date: 'M3 5h18v16H3zM7 3v4m10-4v4M3 10h18',
  search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M16 16l5 5',
  edit: 'M4 16 17 3l4 4L8 20l-5 1zM14 6l4 4',
  trash: 'M3 6h18M9 6V3h6v3m-10 0 1 15h12l1-15M10 10v7m4-7v7',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  list: 'M9 6h12M9 12h12M9 18h12M3 6h1m-1 6h1m-1 6h1',
  info: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 12v5m0-10v1',
  warning: 'M12 3 2 21h20ZM12 10v4m0 3v.4',
  retry: 'M20 9a8 8 0 1 0 0 7M20 4v6h-6',
  home: 'M3 10 12 3l9 7v10H15v-7H9v7H3z',
  tag: 'M3 3h9l9 9-9 9-9-9ZM9 7.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0',
  shield: 'm12 2 8 3v6q0 7-8 11-8-4-8-11V5ZM8.5 12l2 2 5-5',
  external: 'M13 4h7v7m0-7L10 14m-1-9H4v15h15v-5',
  mail: 'M3 5h18v14H3z M3 6l9 7 9-7',
  lock: 'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3M12 14v3',
  login: 'M14 4h6v16h-6M3 12h12m-5-5 5 5-5 5',
  hidden: 'M3 3l18 18M10 5q7-2 12 7l-3 4M6 6l-4 6q6 10 15 6M10 10a3 3 0 0 0 4 4',
};
@Component({
  selector: 'app-icon',
  host: { 'aria-hidden': 'true' },
  template: '<svg class="inline-icon" viewBox="0 0 24 24"><path [attr.d]="paths[name()]"/></svg>',
})
export class Icon {
  readonly name = input.required<keyof typeof paths>();
  protected readonly paths = paths;
}
