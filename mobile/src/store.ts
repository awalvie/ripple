import { useEffect, useMemo, useState } from 'react';
import { Alert, AppState } from 'react-native';
import { marks, outlook, stats } from '../../web/src/lib/cycle.ts';
import { days, range, short, today as now, type Day } from '../../web/src/lib/day.ts';
import { begin, fit, join, lastDay, length, MAX_JOINED, maxDays, nearby, put, runs, type Period } from '../../web/src/lib/periods.ts';

const USUAL = { periodLen: 5, cycleLen: 28, learn: true };
const UNDO_MS = 10_000;

// The range the user is dragging or editing. `open` means the period still runs, so its end stays a guess.
export type Draft = { start: Day; end: Day; replace: Day | null; note: string; open: boolean };
type Snack = { text: string; before: Period[] };

// Invented periods, so there is something to drag. This trial saves nothing.
const sample = (today: Day): Period[] => [95, 67, 39, 11].map((ago) => ({ start: today - ago, end: today - ago + 4, auto: false }));

export function useRipple() {
  const [today, setToday] = useState(now);
  const [periods, setPeriods] = useState(() => sample(now()));
  const [draft, setDraft] = useState<Draft | null>(null);
  const [snack, setSnack] = useState<Snack | null>(null);
  // Goes up on each save. The wheel answers with a ripple.
  const [saves, setSaves] = useState(0);

  useEffect(() => {
    const tick = () => setToday(now());
    const timer = setInterval(tick, 30_000);
    const app = AppState.addEventListener('change', (state) => state === 'active' && tick());
    return () => {
      clearInterval(timer);
      app.remove();
    };
  }, []);
  useEffect(() => {
    if (!snack) return;
    const timer = setTimeout(() => setSnack(null), UNDO_MS);
    return () => clearTimeout(timer);
  }, [snack]);

  const seen = useMemo(() => {
    const st = stats(periods, USUAL);
    return { stats: st, outlook: outlook(periods, today, st), marks: marks(periods, today, st) };
  }, [periods, today]);

  function write(list: Period[], text: string) {
    setSnack({ text, before: periods });
    setPeriods(list);
    setDraft(null);
    setSaves((n) => n + 1);
  }

  // Says so if the saved period is longer than what the user gave.
  function joined(list: Period[], add: Period): string | null {
    const p = list.find((x) => x.start <= add.start && x.end >= add.start);
    if (!p || p.start === add.start) return null;
    return p.auto ? `One period since ${short(p.start)}` : `One period: ${range(p.start, p.end)}`;
  }

  function propose(add: Period, replace: Day | null, text: string) {
    const near = nearby(periods, add, replace);
    const list = put(periods, add, today, replace);
    if (near) {
      const both = join(near, add, today);
      Alert.alert('Is this the same period?', `You logged ${range(near.start, near.end)}. Together: ${range(both.start, lastDay(both, today))}.`, [
        {
          text: 'One period',
          onPress: () => {
            const rest = periods.filter((p) => p.start !== replace && p.start !== near.start);
            const one = put(rest, both, today);
            write(one, joined(one, add) ?? text);
          },
        },
        { text: 'Two periods', onPress: () => write(list, text) },
        { text: 'Cancel', style: 'cancel' },
      ]);
      return;
    }
    const old = periods.find((p) => p.start === replace);
    const max = Math.max(MAX_JOINED, old ? length(old) : 0);
    if (list.some((p) => p.start <= add.start && p.end >= add.start && length(p) > max)) {
      Alert.alert('Too many days', `Joined to the period beside it, this is over ${MAX_JOINED} days.`);
      return;
    }
    write(list, joined(list, add) ?? text);
  }

  function running(start: Day): Period {
    // Without the last period: it is not over, so it does not count.
    const { periodLen } = stats(periods.slice(0, -1), USUAL);
    return { start, end: Math.max(today, start + periodLen - 1), auto: true };
  }

  return {
    today,
    periods,
    draft,
    snack,
    saves,
    ...seen,
    setDraft,
    start: (day: Day) => propose(begin(periods, day, seen.stats.periodLen), null, 'Period started'),
    endToday() {
      const last = periods.at(-1);
      if (last) write([...periods.slice(0, -1), { start: last.start, end: Math.max(last.start, today), auto: false }], 'Period ended today');
    },
    goOn() {
      const last = periods.at(-1);
      if (last) write([...periods.slice(0, -1), running(last.start)], 'Period still going');
    },
    edit: (p: Period) => setDraft({ start: p.start, end: lastDay(p, today), replace: p.start, note: '', open: runs(p, today) }),
    // A running period runs on while its end is today.
    stretch(anchor: Day, other: Day, replace: Day | null, open = false) {
      const r = fit(anchor, other, maxDays(periods, replace), today);
      setDraft({ ...r, replace, open: open && r.end === today });
    },
    saveDraft() {
      if (draft) propose(draft.open ? running(draft.start) : { start: draft.start, end: draft.end, auto: false }, draft.replace, 'Period saved');
    },
    remove(p: Period) {
      const last = lastDay(p, today);
      Alert.alert('Remove this period?', `${range(p.start, last)} (${days(last - p.start + 1)})`, [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          onPress: () =>
            write(
              periods.filter((x) => x.start !== p.start),
              'Period removed',
            ),
        },
      ]);
    },
    undo() {
      if (snack) setPeriods(snack.before);
      setSnack(null);
      setDraft(null);
    },
  };
}

export type Ripple = ReturnType<typeof useRipple>;
