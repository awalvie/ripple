import { medium, toISO, type Day } from './day.ts';
import type { Outlook } from './cycle.ts';

// A web page cannot schedule a notification for a time when it is closed.
// So the two reminders go into the phone's own calendar, as events with an alert at 9:00.
export type ReminderSettings = { tomorrow: boolean; late: boolean; details: boolean };
export type Reminder = { id: 'tomorrow' | 'late'; day: Day; text: string };

export function reminders(out: Outlook, today: Day, hour: number, set: ReminderSettings): Reminder[] {
  if (out.kind === 'none' || out.kind === 'stale') return [];
  const list: Reminder[] = [];
  if (set.tomorrow) {
    list.push({ id: 'tomorrow', day: out.next - 1, text: set.details ? 'Your period is expected tomorrow.' : 'Time to check in.' });
  }
  if (set.late) {
    list.push({
      id: 'late',
      day: out.next + 3,
      text: set.details ? 'Your period is 3 days late.' : 'A check-in is due.',
    });
  }
  return list.filter((r) => r.day > today || (r.day === today && hour < 9));
}

// What was put in the calendar, saved as text: "tomorrow:2026-12-27:Time to check in.|late:..."
const entry = (r: Reminder): string => `${r.id}:${toISO(r.day)}:${r.text}`;
const entries = (calendar: string): string[] => calendar.split('|').filter(Boolean);

// A reminder that has passed does not make the calendar old.
export const isOld = (list: Reminder[], calendar: string): boolean => list.some((r) => !entries(calendar).includes(entry(r)));

// Events still to come that the user has since switched off. Ripple cannot delete them.
export const leftovers = (list: Reminder[], calendar: string, today: Day): string[] =>
  entries(calendar).filter((e) => {
    const [id, date] = e.split(':');
    return (date ?? '') >= toISO(today) && !list.some((r) => r.id === id);
  });

export const added = (list: Reminder[], calendar: string, today: Day): string =>
  [...list.map(entry), ...leftovers(list, calendar, today)].join('|');

export function calendarFile(list: Reminder[], now = new Date()): string {
  const stamp = now.toISOString().replace(/[-:]|\.\d+/g, '');
  const events = list.flatMap((r) => {
    const day = toISO(r.day).replaceAll('-', '');
    return [
      'BEGIN:VEVENT',
      // The same id each time, so a new file moves the old event and does not add one.
      `UID:ripple-${r.id}@ripple.local`,
      `SEQUENCE:${Math.floor(now.getTime() / 1000)}`,
      `DTSTAMP:${stamp}`,
      // No time zone: 9:00 where the phone is.
      `DTSTART:${day}T090000`,
      `DTEND:${day}T091500`,
      `SUMMARY:Ripple: ${r.text}`,
      'TRANSP:TRANSPARENT',
      'CLASS:PRIVATE',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:Ripple: ${r.text}`,
      'TRIGGER:PT0S',
      'END:VALARM',
      'END:VEVENT',
    ];
  });
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Ripple//EN', 'METHOD:PUBLISH', ...events, 'END:VCALENDAR', ''].join('\r\n');
}

export const nextText = (day: Day | undefined): string => (day === undefined ? '' : ` Next: ${medium(day)}`);
