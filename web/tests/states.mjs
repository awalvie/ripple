// Shared by the browser test and the uicheck walk: a fixed date and saved data for each state.

// Runs before the page. `new Date()` gives the chosen day at 12:00, and time goes on from there.
export const clock = (iso) => `(() => {
  const Real = Date, shift = new Real('${iso}T12:00:00').getTime() - Real.now();
  window.Date = class extends Real {
    constructor(...a) { a.length ? super(...a) : super(Real.now() + shift); }
    static now() { return Real.now() + shift; }
  };
})()`;

export const TODAY = '2026-12-11';
const p = (start, end, auto = false) => ({ start, end, auto });
export const SAMPLE = [p('2026-09-07', '2026-09-11'), p('2026-10-04', '2026-10-08'), p('2026-11-02', '2026-11-06'), p('2026-11-30', '2026-12-04')];
const before = SAMPLE.slice(0, 3);

export function saved(periods, settings = {}) {
  return JSON.stringify({
    app: 'ripple',
    version: 1,
    consentAt: '2026-09-01T10:00:00.000Z',
    onboarded: true,
    periods,
    settings: { periodLen: 5, cycleLen: 28, learn: true, asked: true, dragged: true, ...settings },
  });
}

export const STATES = {
  home: saved(SAMPLE),
  progress: saved([...before, p('2026-12-09', '2026-12-13', true)]),
  ended: saved([...before, p('2026-12-06', '2026-12-10')]),
  late: saved([p('2026-09-14', '2026-09-18'), p('2026-10-12', '2026-10-16'), p('2026-11-10', '2026-11-14')]),
  stale: saved([p('2026-09-07', '2026-09-11'), p('2026-10-05', '2026-10-09'), p('2026-11-02', '2026-11-06')]),
  due: saved([p('2026-09-18', '2026-09-22'), p('2026-10-16', '2026-10-20'), p('2026-11-13', '2026-11-17')]),
  empty: saved([], { dragged: false, asked: false }),
  irregular: saved([p('2026-08-01', '2026-08-06'), p('2026-08-24', '2026-08-28'), p('2026-10-02', '2026-10-07'), p('2026-11-01', '2026-11-05'), p('2026-11-28', '2026-12-03')]),
  long: saved(
    Array.from({ length: 30 }, (_, i) => {
      const day = (n) => new Date(Date.UTC(2026, 10, 30 - i * 28 + n)).toISOString().slice(0, 10);
      return p(day(0), day(4));
    }).reverse(),
    { remindTomorrow: true, remindLate: true, remindDetails: true, calendar: 'old' },
  ),
};
