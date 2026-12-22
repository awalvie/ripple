import { gap, type Stats } from './cycle.ts';
import { days, parts, range, short, type Day } from './day.ts';
import { guessed, length, runs, type Period } from './periods.ts';

const MOST = 12;

// What a doctor or nurse asks for, as plain text. `list` is sorted by start.
export function summary(list: Period[], st: Stats, today: Day): string {
  const last = list.at(-1);
  if (!last) return '';
  const kind = st.estimate ? 'Usual' : 'Average';
  const [min, max] = st.spread ?? [0, 0];
  const recent = list.slice(-MOST);
  const rows = recent.map((p, i) => {
    const n = gap(p, recent[i + 1] ?? p);
    const long = runs(p, today) ? 'not over yet' : `${guessed(p, today) ? 'about ' : ''}${days(length(p))}`;
    return `${short(p.start)} ${parts(p.start).y}: ${long}${n === null ? '' : `, cycle ${days(n)}`}`;
  });
  return [
    `My periods, ${short(today)} ${parts(today).y}`,
    '',
    `Last period: ${runs(last, today) || guessed(last, today) ? `started ${short(last.start)}` : range(last.start, last.end)}`,
    `${kind} period: ${days(st.periodLen)}`,
    `${kind} cycle: ${days(st.cycleLen)}${max > min ? ` (${min} to ${max})` : ''}`,
    '',
    ...rows.reverse(),
  ].join('\n');
}
