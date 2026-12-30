import loadContent from 'virtual:content';

import { version } from '../package.json';
import { startGame } from './game/game';
import { formAddress, ISSUES, REPORT_SERVICE, REPORT_WORDS } from './game/presenters/report';
import { TRANSFER_WORDS } from './game/presenters/transfer';
import { Speakers } from './platform/audio/speakers';
import { ActionState } from './platform/input/actions';
import { Controls, type KeyboardLayout } from './platform/input/controls';
import { connectKeyboard } from './platform/input/devices';
import { TouchPad } from './platform/input/touchPad';
import { playOffline } from './platform/offline';
import { ReportBox } from './platform/reportBox';
import { browserName, sendReport } from './platform/reports';
import { Spoken } from './platform/spoken';
import { Store } from './platform/store';
import { TransferBox } from './platform/transfer';
import './style.css';

const element = (id: string): HTMLElement => {
  const found = document.getElementById(id);
  if (found === null) {
    throw new Error(`The page has no element called "${id}"`);
  }
  return found;
};

const actions = new ActionState();
const speakers = new Speakers(() => new AudioContext());
const controls = new Controls();
// Only some browsers can tell which letters are on the keyboard.
void controls.askFor((navigator as { readonly keyboard?: KeyboardLayout }).keyboard);
connectKeyboard(window, actions, controls);
const touch = new TouchPad(
  { stage: element('stage'), pad: element('pad'), words: element('spoken') },
  actions,
  window.matchMedia('(pointer: coarse)'),
);
for (const name of ['keydown', 'pointerup'] as const) {
  window.addEventListener(name, () => {
    speakers.turnOn();
  });
}

// ?seed=7 makes a game that can be repeated exactly, for tests and bug reports.
const fixedSeed = new URLSearchParams(window.location.search).get('seed');

const clipboard = (): Clipboard => navigator.clipboard;
const post = {
  fetch: (address: RequestInfo | URL, how?: RequestInit) => fetch(address, how),
  isOnline: () => navigator.onLine,
};

const service = REPORT_SERVICE;

const spoken = new Spoken(element('spoken'), document.body);
const dates = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' });

startGame({
  parent: element('game'),
  loadContent,
  assets: 'assets/',
  actions,
  controls,
  touch,
  speakers,
  store: new Store(() => window.localStorage, 'dragon-curse/'),
  transfer: new TransferBox(element('stage'), TRANSFER_WORDS, clipboard),
  reporter: new ReportBox(element('stage'), REPORT_WORDS, {
    send: service === null ? null : (report) => sendReport(post, service, ISSUES, report),
    form: formAddress,
    clipboard,
  }),
  version,
  browser: browserName(navigator.userAgent),
  now: () => Date.now(),
  formatDate: (time) => dates.format(time),
  announce: (text, about) => {
    spoken.say(text, about);
  },
  showLargeText: (isShown) => {
    spoken.enlarge(isShown);
    // The picture has more or less room now, and looks for its size when the window changes.
    window.dispatchEvent(new Event('resize'));
  },
  turnText: (way) => {
    spoken.turn(way);
  },
  describe: (text) => {
    element('game').setAttribute('aria-label', text);
  },
  makeSeed: () =>
    fixedSeed === null ? Math.floor(Math.random() * 0x1_0000_0000) : Number(fixedSeed),
  isCalm: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  onReady: () => {
    document.body.classList.add('is-ready');
    // Inside another page, that page decides what is kept.
    if (import.meta.env.PROD && window.parent === window) {
      void playOffline(() => navigator.serviceWorker, 'offline.js');
    }
  },
  // The page itself listens for errors until the game is ready, and says what to do.
  onBroken: () => {
    window.reportError(new Error('Some of the pictures or a part of the story did not arrive'));
  },
});
