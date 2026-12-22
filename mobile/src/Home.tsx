import { useCallback, useRef, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { gap, justEnded, type Kind } from '../../web/src/lib/cycle.ts';
import { days, long, medium, parts, range, weeks, type Day } from '../../web/src/lib/day.ts';
import { anchorOf, guessed, lastDay, periodOn, runs } from '../../web/src/lib/periods.ts';
import { Button, Round } from './Button.tsx';
import { Calendar, type Month } from './Calendar.tsx';
import { Hero } from './Hero.tsx';
import { useRipple, type Draft } from './store.ts';
import { useColours } from './theme.ts';
import { Words } from './Words.tsx';

const monthOf = (day: Day): Month => ({ y: parts(day).y, m: parts(day).m });
const KEY = [
  ['period', 'Period', 'pink'],
  ['expected', 'Expected', 'expect'],
  ['ovulation', 'Ovulation', 'ovulation'],
  ['luteal', 'Luteal', 'mint'],
] as const;

export function Home() {
  const c = useColours();
  const edges = useSafeAreaInsets();
  const app = useRipple();
  const { today, draft, outlook: out } = app;
  const [view, setView] = useState(() => monthOf(today));
  const [selected, setSelected] = useState<Day | null>(null);
  const [picking, setPicking] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [dragged, setDragged] = useState(false);
  // The draft from before the drag.
  const before = useRef<Draft | null>(null);

  const [from, to] = weeks(view.y, view.m);
  const away = view.y !== parts(today).y || view.m !== parts(today).m;
  const period = selected === null ? undefined : periodOn(app.periods, selected);
  const lastMark = Math.max(...app.marks.keys());
  const beyond = 'phase' in out && from > lastMark;
  // The days of the period being edited show as the draft has them, not as they were saved.
  const old = draft ? app.periods.find((p) => p.start === draft.replace) : undefined;
  const shown = old ? new Map([...app.marks].filter(([day]) => day < old.start || day > old.end)) : app.marks;
  const kinds = new Set<Kind>([...app.marks].filter(([day]) => day >= from && day <= to).map(([, m]) => m.kind));

  function what(day: Day): string {
    if (period && day <= today) return `Period, day ${day - period.start + 1}`;
    const kind = app.marks.get(day)?.kind;
    if (kind === 'expected') return 'Period expected';
    if (kind === 'ovulation') return 'Likely ovulation';
    if (kind === 'luteal') return 'Luteal phase';
    if ('last' in out && out.kind !== 'stale' && day > out.last.end && day < out.next) return 'Follicular phase';
    if (day <= today) {
      const next = app.periods.findIndex((p) => p.start > day);
      return next > 0 && gap(app.periods[next - 1], app.periods[next]!) !== null ? 'Follicular phase' : 'Nothing logged';
    }
    if (!('phase' in out)) return 'No estimate yet';
    return day > lastMark ? 'Too far ahead to say' : 'Nothing expected';
  }

  // Changes the month only if the day is not on screen.
  function show(day: Day) {
    if (day < from || day > to) setView(monthOf(day));
  }

  function onDrag(start: Day, day: Day) {
    if (!dragging) {
      setDragging(true);
      before.current = draft;
      setSelected(null);
      setPicking(false);
    }
    const was = dragging ? before.current : draft;
    // A drag from inside a range moves one end of it. The range being edited comes before the saved ones.
    const inside = was !== null && start >= was.start && start <= was.end;
    const saved = inside ? undefined : periodOn(app.periods, start);
    const same = inside || (saved !== undefined && saved.start === was?.replace);
    const base = same ? was : saved && { start: saved.start, end: lastDay(saved, today) };
    const open = same ? was!.open : saved ? runs(saved, today) : false;
    const replace = (same ? undefined : saved?.start) ?? was?.replace ?? null;
    app.stretch(base ? anchorOf(base, start, day) : start, day, replace, open);
  }
  function onDrop(start: Day | null) {
    setDragging(false);
    if (start === null) return app.setDraft(before.current);
    setDragged(true);
    if (draft) show(draft.end);
  }
  function onTap(day: Day) {
    if (picking) {
      if (day > today) return;
      setPicking(false);
      app.start(day);
    } else if (draft) {
      // A tap moves the end that is nearer.
      const start = day < draft.start || day - draft.start < draft.end - day;
      app.stretch(start ? draft.end : draft.start, day, draft.replace, draft.open);
      show(day);
    } else {
      setSelected(selected === day ? null : day);
      show(day);
    }
  }
  // The days keep one function, so a drag does not draw all of them again.
  const tap = useRef(onTap);
  tap.current = onTap;
  const steadyTap = useCallback((day: Day) => tap.current(day), []);

  // Moves one end of the range by a day.
  function nudge(end: 'start' | 'end', by: number) {
    if (!draft) return;
    if (end === 'start') app.stretch(draft.end, draft.start + by, draft.replace, draft.open);
    else app.stretch(draft.start, draft.end + by, draft.replace, draft.open);
    show(end === 'start' ? draft.start + by : draft.end + by);
  }
  const act = (fn: () => void) => () => {
    setSelected(null);
    setView(monthOf(today));
    fn();
  };

  const card = { backgroundColor: c.surface, borderRadius: 24 } as const;
  const line = { flexDirection: 'row', gap: 12 } as const;
  const n = draft ? draft.end - draft.start + 1 : 0;

  function dock() {
    if (draft && dragging && !before.current) {
      return (
        <View style={{ minHeight: 56, alignItems: 'center', justifyContent: 'center' }}>
          <Words size={17} weight={700} colour="title">
            {range(draft.start, draft.end)} · {days(n)}
          </Words>
          {draft.note !== '' && (
            <Words size={13} weight={600} colour="amber-ink">
              {draft.note}
            </Words>
          )}
        </View>
      );
    }
    if (draft) {
      const moved = old && (draft.end < old.start || draft.start > old.end);
      return (
        <>
          <View style={[card, { padding: 16, gap: 8 }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
              <Words size={17} weight={700} colour="title" style={{ flexShrink: 1 }}>
                {draft.replace === null ? 'New period' : moved ? 'Move the period here' : 'Edit dates'}
              </Words>
              <Words size={17} weight={600}>
                {days(n)}
              </Words>
            </View>
            {draft.note !== '' && (
              <Words size={13} weight={600} colour="amber-ink">
                {draft.note}
              </Words>
            )}
            <End name="First day" text={medium(draft.start)} less more={n > 1} onMove={(by) => nudge('start', by)} />
            <End name="Last day" text={draft.open ? 'Still going' : medium(draft.end)} less={n > 1} more={draft.end < today} onMove={(by) => nudge('end', by)} />
          </View>
          <View style={line}>
            <Button text="Cancel" soft onPress={() => app.setDraft(null)} />
            <Button text={`Save ${days(n)}`} onPress={app.saveDraft} style={{ flex: 1 }} />
          </View>
        </>
      );
    }
    if (picking) {
      return (
        <View style={[line, { alignItems: 'center', justifyContent: 'space-between', minHeight: 56 }]}>
          <Words weight={600} colour="title">
            Tap the first day
          </Words>
          <Button text="Cancel" soft small onPress={() => setPicking(false)} />
        </View>
      );
    }
    if (selected !== null) {
      return (
        <View style={[card, { padding: 16, gap: 12 }]}>
          <View style={[line, { justifyContent: 'space-between' }]}>
            <View style={{ flexShrink: 1 }}>
              <Words size={15} colour="ink-2">
                {long(selected)}
              </Words>
              <Words size={17} weight={700} colour="title">
                {what(selected)}
              </Words>
              {period && guessed(period, today) && (
                <Words size={15} colour="ink-2">
                  Last day is a guess
                </Words>
              )}
            </View>
            <Round sign="close" label="Close" onPress={() => setSelected(null)} />
          </View>
          {period ? (
            <View style={line}>
              <Button
                text="Edit dates"
                soft
                small
                style={{ flex: 1 }}
                onPress={() => {
                  setSelected(null);
                  app.edit(period);
                }}
              />
              <Button
                text="Remove"
                soft
                small
                style={{ flex: 1 }}
                onPress={() => {
                  setSelected(null);
                  app.remove(period);
                }}
              />
            </View>
          ) : (
            selected <= today && (
              <Button
                text="Period started this day"
                soft
                small
                onPress={() => {
                  setSelected(null);
                  app.start(selected);
                }}
              />
            )
          )}
        </View>
      );
    }
    if (away) return <Button text="Back to today" soft onPress={() => setView(monthOf(today))} />;
    if (out.kind === 'late' || out.kind === 'stale') {
      return (
        <View style={line}>
          <Button text="Started earlier" soft onPress={() => setPicking(true)} />
          <Button text="Period started today" style={{ flex: 1 }} onPress={act(() => app.start(today))} />
        </View>
      );
    }
    const ended = out.kind === 'period' && !out.last.auto && out.last.end === today;
    if (ended || (out.kind !== 'none' && justEnded(out.last, today))) return <Button text="Period still going" soft onPress={act(app.goOn)} />;
    if (out.kind === 'period') return <Button text="Period ended today" onPress={act(app.endToday)} />;
    return <Button text="Period started today" onPress={act(() => app.start(today))} />;
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.ground, paddingTop: edges.top }}>
      <ScrollView alwaysBounceVertical={false} contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 16, gap: 16 }}>
        {/* The month and the dates need the room. The card leaves after the drag, so the days do not move under the finger. */}
        {(!draft || (dragging && !before.current)) && <Hero app={app} />}
        <View style={[card, { paddingHorizontal: 12, paddingVertical: 16 }]}>
          <Calendar
            today={today}
            marks={shown}
            range={draft}
            selected={selected}
            max={picking ? today : undefined}
            view={view}
            setView={setView}
            onTap={steadyTap}
            onDrag={onDrag}
            onDrop={onDrop}
          />
          {((!away && !dragged && !draft && !picking) || beyond) && (
            <Words size={13} weight={600} colour="title" style={{ paddingTop: 8, textAlign: 'center' }}>
              {beyond ? 'Too far ahead to predict' : 'Drag to log a period'}
            </Words>
          )}
          {kinds.size > 0 && (!draft || dragging) && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 12, rowGap: 8, paddingTop: 16 }}>
              {KEY.filter(([kind]) => kinds.has(kind)).map(([kind, name, colour]) => (
                <View key={kind} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: c[colour] }} />
                  <Words size={13} colour="ink-2">
                    {name}
                  </Words>
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
      <View style={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: Math.max(edges.bottom, 16), gap: 12 }}>
        {app.snack && !draft && (
          <View
            accessibilityLiveRegion="polite"
            style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 52, paddingLeft: 16, borderRadius: 16, backgroundColor: c.snack }}
          >
            <Words weight={600} colour="snack-ink" style={{ flexShrink: 1 }}>
              {app.snack.text}
            </Words>
            <Pressable accessibilityRole="button" onPress={app.undo} style={{ minHeight: 52, minWidth: 72, alignItems: 'center', justifyContent: 'center' }}>
              <Words weight={700} colour="snack-act">
                Undo
              </Words>
            </Pressable>
          </View>
        )}
        {dock()}
      </View>
    </View>
  );
}

type EndProps = { name: string; text: string; less: boolean; more: boolean; onMove: (by: number) => void };

function End({ name, text, less, more, onMove }: EndProps) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
      <Words weight={600} colour="ink-2">
        {name}
      </Words>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Round sign="back" label={`${name}: one day earlier`} disabled={!less} onPress={() => onMove(-1)} />
        <Words weight={700} style={{ minWidth: 100, textAlign: 'center' }}>
          {text}
        </Words>
        <Round sign="next" label={`${name}: one day later`} disabled={!more} onPress={() => onMove(1)} />
      </View>
    </View>
  );
}
