import { marks, outlook, stats } from './cycle.ts';
import { empty, LIMITS, parse, serialize, type Data, type Settings } from './data.ts';
import { range, short, today, toISO, type Day } from './day.ts';
import { begin, byStart, join, length, MAX_DAYS, MAX_JOINED, nearby, put, runs, type Period } from './periods.ts';
import { summary } from './summary.ts';
import { added, calendarFile, isOld, leftovers, reminders } from './reminders.ts';

const KEY = 'ripple';
// Saved data that this version cannot read. It is never overwritten.
const UNREAD = 'ripple-unreadable';
const UNDO_MS = 10_000;
const RIPPLE_MS = 1100;

export type Dialog =
  | { kind: 'cycle' }
  | { kind: 'share'; text: string }
  | { kind: 'install' }
  | { kind: 'remind' }
  | { kind: 'remove'; period: Period }
  | { kind: 'same'; add: Period; replace: Day | null; near: Period; text: string }
  | { kind: 'clear' }
  | { kind: 'restore'; data: Data }
  | { kind: 'unreadable'; text: string }
  | { kind: 'message'; title: string; body: string };

type Snack = { id: number; text: string; undo: (() => void) | null };

function read(): { data: Data; unread: string | null } {
  try {
    const text = localStorage.getItem(KEY);
    if (!text) return { data: empty(), unread: null };
    const data = parse(text);
    if (data) return { data, unread: null };
    if (!localStorage.getItem(UNREAD)) localStorage.setItem(UNREAD, text);
    return { data: empty(), unread: text };
  } catch {
    return { data: empty(), unread: null };
  }
}

// Plain http has no clipboard API, so this uses the older way there.
async function copy(text: string): Promise<boolean> {
  if (navigator.clipboard) {
    return navigator.clipboard.writeText(text).then(
      () => true,
      () => false,
    );
  }
  let done = false;
  const fill = (e: ClipboardEvent) => {
    e.clipboardData?.setData('text/plain', text);
    e.preventDefault();
    done = true;
  };
  document.addEventListener('copy', fill, { once: true });
  document.execCommand('copy');
  document.removeEventListener('copy', fill);
  return done;
}

function saveFile(name: string, type: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

// Chrome's own install question. TypeScript does not know this event.
type InstallEvent = Event & { prompt: () => Promise<unknown> };

const isApp = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
// iPads say they are Macs. A Mac has no touch screen.
const isApple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

class Ripple {
  #first = read();
  data = $state<Data>(this.#first.data);
  today = $state<Day>(today());
  hour = $state(new Date().getHours());
  dialog = $state<Dialog | null>(this.#first.unread === null ? null : { kind: 'unreadable', text: this.#first.unread });
  snack = $state<Snack | null>(null);
  // The range the user is dragging or editing.
  // `open` means the period still runs, so its end stays a guess. `back` is the screen the edit began on.
  draft = $state<{ start: Day; end: Day; replace: Day | null; note: string; open: boolean; back: string } | null>(null);
  #install = $state.raw<InstallEvent | null>(null);
  // iPhones have no install question, so Ripple shows the steps.
  steps = !isApp() && isApple();
  canInstall = $derived(this.steps || this.#install !== null);
  // Goes up on each save. The wheel answers with a ripple.
  saves = $state(0);

  periods = $derived(byStart(this.data.periods));
  settings = $derived(this.data.settings);
  stats = $derived(stats(this.periods, this.settings));
  outlook = $derived(outlook(this.periods, this.today, this.stats));
  marks = $derived(marks(this.periods, this.today, this.stats));
  reminders = $derived(
    reminders(this.outlook, this.today, this.hour, {
      tomorrow: this.settings.remindTomorrow,
      late: this.settings.remindLate,
      details: this.settings.remindDetails,
    }),
  );
  // What the reminder question offers.
  offer = $derived(reminders(this.outlook, this.today, this.hour, { tomorrow: true, late: true, details: false }));
  calendarOld = $derived(isOld(this.reminders, this.settings.calendar));
  calendarExtra = $derived(
    leftovers(this.reminders, this.settings.calendar, this.today).filter((e) =>
      e.startsWith('late') ? !this.settings.remindLate : !this.settings.remindTomorrow,
    ),
  );

  // True while the user points at the message or has the focus in it.
  held = $state(false);
  #snacks = 0;

  constructor() {
    const tick = () => {
      this.today = today();
      this.hour = new Date().getHours();
    };
    setInterval(tick, 30_000);
    // The time to undo stops while a sheet covers the message, or while the user is on it.
    $effect.root(() => {
      $effect(() => {
        if (!this.snack || this.dialog || this.held) return;
        const timer = setTimeout(() => (this.snack = null), UNDO_MS);
        return () => clearTimeout(timer);
      });
    });
    addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      this.#install = e as InstallEvent;
    });
    addEventListener('appinstalled', () => (this.#install = null));
    document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && tick());
    // Another tab changed the data.
    addEventListener('storage', (e) => {
      if (e.key !== KEY && e.key !== null) return;
      this.data = read().data;
      this.draft = null;
      this.dialog = null;
      this.hideSnack();
    });
  }

  // Returns false, and says so, if the browser did not store the data.
  #save(): boolean {
    try {
      localStorage.setItem(KEY, serialize(this.data));
      return true;
    } catch {
      this.dialog = {
        kind: 'message',
        title: 'Not saved',
        body: 'Leave private browsing or free some space, then try again.',
      };
      return false;
    }
  }

  // Changes the data and stores it. If the browser does not store it, the change goes away, so the screen never shows more than is saved.
  #commit(change: () => void): boolean {
    const before = $state.snapshot(this.data);
    change();
    if (this.#save()) return true;
    this.data = before;
    return false;
  }

  say(text: string, undo: (() => void) | null = null) {
    this.snack = { id: ++this.#snacks, text, undo };
  }

  hideSnack() {
    this.snack = null;
  }

  undo() {
    const undo = this.snack?.undo;
    this.hideSnack();
    undo?.();
  }

  // Onboarding

  agree() {
    this.#commit(() => (this.data.consentAt = new Date().toISOString()));
    // Ask the browser not to clear the data when space is low.
    void navigator.storage?.persist?.().catch(() => false);
  }

  finish(start: Day | null) {
    const saved = this.#commit(() => (this.data.onboarded = true));
    if (saved && start !== null) this.start(start);
  }

  // Periods

  #write(list: Period[], text: string) {
    const before = $state.snapshot(this.data.periods);
    if (!this.#commit(() => (this.data.periods = list))) return;
    this.draft = null;
    this.saves++;
    this.say(text, () => {
      this.draft = null;
      this.#commit(() => (this.data.periods = before));
    });
    // Wait for the ripple to end, then ask.
    if (list.length > 0 && !this.settings.asked) setTimeout(() => this.#remind(), RIPPLE_MS);
  }

  // Asks only when there is a date to add.
  #remind() {
    const { remindTomorrow, remindLate } = this.settings;
    const busy = document.querySelector('dialog[open], .pick');
    if (this.offer.length && !remindTomorrow && !remindLate && !busy && this.periods.length && !this.settings.asked && !this.dialog && !this.draft) this.dialog = { kind: 'remind' };
  }

  #propose(add: Period, replace: Day | null, text: string) {
    const near = nearby(this.periods, add, replace);
    const list = put(this.periods, add, this.today, replace);
    if (near) this.dialog = { kind: 'same', add, replace, near, text };
    else if (list.some((p) => p.start <= add.start && p.end >= add.start && length(p) > Math.max(MAX_JOINED, this.#oldLength(replace)))) {
      this.dialog = {
        kind: 'message',
        title: 'Too many days',
        body: `Joined to the period beside it, this is over ${MAX_JOINED} days.`,
      };
    } else this.#write(list, this.#joined(list, add) ?? text);
  }

  // Says so if the saved period is longer than what the user gave.
  #joined(list: Period[], add: Period): string | null {
    const p = list.find((x) => x.start <= add.start && x.end >= add.start);
    if (!p || p.start === add.start) return null;
    return p.auto ? `One period since ${short(p.start)}` : `One period: ${range(p.start, p.end)}`;
  }

  answerSame(same: boolean) {
    const d = this.dialog;
    if (d?.kind !== 'same') return;
    this.dialog = null;
    if (!same) return this.#write(put(this.periods, d.add, this.today, d.replace), d.text);
    const rest = this.periods.filter((p) => p.start !== d.replace && p.start !== d.near.start);
    const list = put(rest, join(d.near, d.add, this.today), this.today);
    this.#write(list, this.#joined(list, d.add) ?? d.text);
  }

  start(day: Day) {
    this.#propose(begin(this.periods, day, this.stats.periodLen), null, 'Period started');
  }

  // The user sets the last period's end to today.
  endToday(text: string) {
    const last = this.periods.at(-1);
    if (!last) return;
    this.#write([...this.periods.slice(0, -1), { start: last.start, end: Math.max(last.start, this.today), auto: false }], text);
  }

  // The last period runs on. Its end is a guess again.
  goOn() {
    const last = this.periods.at(-1);
    if (last) this.#write([...this.periods.slice(0, -1), this.#running(last.start)], 'Period still going');
  }

  #running(start: Day): Period {
    // Without the last period: it is not over, so it does not count.
    const { periodLen } = stats(this.periods.slice(0, -1), this.settings);
    return { start, end: Math.max(this.today, start + periodLen - 1), auto: true };
  }

  #oldLength(replace: Day | null): number {
    const old = this.periods.find((p) => p.start === replace);
    return old ? length(old) : 0;
  }

  // Joined periods are longer than one drag. An edit does not cut them.
  maxDays(replace: Day | null): number {
    const old = this.#oldLength(replace);
    return old >= MAX_DAYS ? Math.max(MAX_JOINED, old) : MAX_DAYS;
  }

  edit(p: Period, back = '') {
    const open = runs(p, this.today);
    this.draft = { start: p.start, end: Math.max(p.start, Math.min(p.end, this.today)), replace: p.start, note: '', open, back };
  }

  // Keeps a range inside the rules. `anchor` stays where it is. A running period runs on while its end is today.
  setDraft(anchor: Day, other: Day, replace: Day | null, open = false) {
    let end = other;
    let note = '';
    if (end > this.today) {
      end = this.today;
      note = 'Up to today only';
    }
    const max = this.maxDays(replace);
    if (Math.abs(end - anchor) >= max) {
      end = anchor + (end > anchor ? max - 1 : 1 - max);
      note = `Up to ${max} days`;
    }
    const last = Math.max(anchor, end);
    this.draft = { start: Math.min(anchor, end), end: last, replace, note, open: open && last === this.today, back: this.draft?.back ?? '' };
  }

  saveDraft() {
    const d = this.draft;
    if (d) this.#propose(d.open ? this.#running(d.start) : { start: d.start, end: d.end, auto: false }, d.replace, 'Period saved');
  }

  remove(p: Period) {
    this.dialog = null;
    this.#write(
      this.periods.filter((x) => x.start !== p.start),
      'Period removed',
    );
  }

  // Settings

  set<K extends keyof Settings>(key: K, value: Settings[K]) {
    this.#commit(() => (this.data.settings[key] = value));
  }

  setLength(key: 'periodLen' | 'cycleLen', value: number) {
    const [min, max] = LIMITS[key];
    this.set(key, Math.min(max, Math.max(min, value)));
  }

  allowReminders() {
    this.dialog = null;
    if (this.#commit(() => Object.assign(this.data.settings, { asked: true, remindTomorrow: true, remindLate: true }))) this.addToCalendar(true);
  }

  refuseReminders() {
    this.dialog = null;
    this.set('asked', true);
  }

  addToCalendar(tell = false) {
    if (this.reminders.length) saveFile('ripple-reminders.ics', 'text/calendar', calendarFile(this.reminders));
    if (tell) this.say('Open the file to finish');
    this.set('calendar', added(this.reminders, this.settings.calendar, this.today));
  }

  saveUnreadable(text: string) {
    saveFile('ripple-unreadable.json', 'application/json', text);
  }

  install() {
    if (this.steps) this.dialog = { kind: 'install' };
    // The browser lets a page ask only once with each event.
    void this.#install?.prompt().catch(() => {});
    this.#install = null;
  }

  openShare() {
    this.dialog = { kind: 'share', text: summary(this.periods, this.stats, this.today) };
  }

  async share(text: string) {
    try {
      if (navigator.share) await navigator.share({ text });
      else if (await copy(text)) this.say('Summary copied');
      else throw new Error('no clipboard');
      this.dialog = null;
    } catch (e) {
      // The user closed the share menu.
      if (e instanceof DOMException && e.name === 'AbortError') return;
      saveFile('ripple-summary.txt', 'text/plain', text);
      this.dialog = null;
      this.say('Summary saved');
    }
  }

  exportData() {
    this.set('copied', toISO(this.today));
    saveFile(`ripple-${toISO(this.today)}.json`, 'application/json', serialize(this.data));
    this.say('Copy saved');
  }

  async readFile(file: File) {
    const data = parse(await file.text());
    this.dialog = data
      ? { kind: 'restore', data }
      : { kind: 'message', title: 'Not a Ripple file', body: 'Choose a file you exported.' };
  }

  restore(data: Data) {
    const before = $state.snapshot(this.data);
    this.dialog = null;
    this.draft = null;
    // A new phone has an empty calendar, and this phone already gave consent.
    const next = { ...data, onboarded: true, consentAt: this.data.consentAt, settings: { ...data.settings, calendar: '' } };
    if (!this.#commit(() => (this.data = next))) return;
    this.say('Data restored', () => {
      this.draft = null;
      this.#commit(() => (this.data = before));
    });
  }

  clear() {
    this.dialog = null;
    this.draft = null;
    this.hideSnack();
    this.data = empty();
    try {
      localStorage.removeItem(KEY);
      localStorage.removeItem(UNREAD);
    } catch {
      // Nothing was stored.
    }
    location.hash = '';
  }
}

export const app = new Ripple();
