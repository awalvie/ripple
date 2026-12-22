import * as Haptics from 'expo-haptics';
import { memo, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { GestureDetector, useCompetingGestures, usePanGesture } from 'react-native-gesture-handler';
import type { Kind, Mark } from '../../web/src/lib/cycle.ts';
import { fromYMD, long, monthTitle, parts, weeks, type Day } from '../../web/src/lib/day.ts';
import { Round } from './Button.tsx';
import { useColours } from './theme.ts';
import { Words } from './Words.tsx';

export type Month = { y: number; m: number };

type Props = {
  today: Day;
  marks: Map<Day, Mark>;
  range: { start: Day; end: Day } | null;
  selected: Day | null;
  // No taps after this day.
  max?: Day;
  view: Month;
  setView: (view: Month) => void;
  onTap: (day: Day) => void;
  onDrag: (from: Day, to: Day) => void;
  // `from` is null if the system took over the touch.
  onDrop: (from: Day | null) => void;
};

const SAYS: Record<Kind, string> = { period: 'period', expected: 'period expected', ovulation: 'likely ovulation', luteal: 'luteal phase' };
// How far a finger goes across before it is a drag, and up or down before it is a scroll.
const SLOP = 10;
// A finger that rests this long can then drag in any direction.
const HOLD_MS = 220;
// How far a resting finger may slip.
const REST = 8;

// The marks are smaller than the cells, so the gaps between them match and a finger still has the whole cell.
const sizes = (width: number) => (width < 316 ? [34, 46] : width < 356 ? [36, 48] : width < 406 ? [40, 52] : [44, 56]) as [number, number];

export function Calendar({ today, marks, range, selected, max = Infinity, view, setView, onTap, onDrag, onDrop }: Props) {
  const [width, setWidth] = useState(0);
  const [mark, row] = sizes(width);
  const first = fromYMD(view.y, view.m, 1);
  const last = fromYMD(view.y, view.m + 1, 0);
  // Whole weeks from Monday, with the days of the months next to this one.
  const [from, to] = weeks(view.y, view.m);
  const cells = Array.from({ length: to - from + 1 }, (_, i) => from + i);

  const inRange = (day: Day) => range !== null && day >= range.start && day <= range.end;
  // Days that a band joins: the range being edited, or likely ovulation and the luteal phase after it.
  const band = (day: Day) => {
    if (inRange(day)) return 'draft';
    const k = marks.get(day)?.kind;
    return k === 'ovulation' || k === 'luteal' ? 'cycle' : '';
  };
  const joins = (day: Day, other: Day) => band(day) !== '' && band(day) === band(other);

  function move(by: number) {
    const p = parts(fromYMD(view.y, view.m + by, 1));
    setView({ y: p.y, m: p.m });
  }

  const dayAt = (x: number, y: number): Day => {
    const col = Math.min(6, Math.max(0, Math.floor((x / width) * 7)));
    const line = Math.min(cells.length / 7 - 1, Math.max(0, Math.floor(y / row)));
    return from + line * 7 + col;
  };

  // Where the finger came down, and the day it is on now. `moved` is false until it reaches another day.
  const touch = useRef<{ start: Day; at: Day; moved: boolean } | null>(null);
  // Where the finger came down. iPhones forget it when the drag begins, some points later.
  const down = useRef<Day | null>(null);
  function grab(x: number, y: number) {
    const start = down.current ?? dayAt(x, y);
    touch.current = { start, at: start, moved: false };
    void Haptics.selectionAsync();
    follow(x, y);
  }
  function follow(x: number, y: number) {
    const t = touch.current;
    if (!t || t.start > today) return;
    const day = dayAt(x, y);
    if (day === t.at) return;
    t.at = day;
    t.moved = true;
    void Haptics.selectionAsync();
    onDrag(t.start, day);
  }
  function release(canceled: boolean) {
    const t = touch.current;
    touch.current = null;
    if (!t) return;
    if (t.moved) onDrop(canceled ? null : t.start);
    // A long, still press is a slow tap.
    else if (!canceled) onTap(t.start);
  }
  // Across is a drag at once. Up and down scrolls the page, unless the finger rested first.
  const across = usePanGesture({
    activeOffsetX: [-SLOP, SLOP],
    failOffsetY: [-SLOP, SLOP],
    disableReanimated: true,
    onBegin: (e) => {
      down.current = dayAt(e.x, e.y);
    },
    onActivate: (e) => grab(e.x, e.y),
    onUpdate: (e) => follow(e.x, e.y),
    onDeactivate: (e) => release(e.canceled),
  });
  const held = usePanGesture({
    activateAfterLongPress: HOLD_MS,
    // Below SLOP: at exactly 10 points the library takes a swipe for a hold.
    failOffsetX: [-REST, REST],
    failOffsetY: [-REST, REST],
    disableReanimated: true,
    onBegin: (e) => {
      down.current = dayAt(e.x, e.y);
    },
    onActivate: (e) => grab(e.x, e.y),
    onUpdate: (e) => follow(e.x, e.y),
    onDeactivate: (e) => release(e.canceled),
  });
  const gesture = useCompetingGestures(across, held);

  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 4 }}>
        <Round sign="back" label="Previous month" onPress={() => move(-1)} />
        <Words size={18} weight={700} colour="title" accessibilityRole="header" accessibilityLiveRegion="polite">
          {monthTitle(view.y, view.m)}
        </Words>
        <Round sign="next" label="Next month" disabled={last >= max} onPress={() => move(1)} />
      </View>
      <View style={{ flexDirection: 'row', paddingBottom: 4 }} accessibilityElementsHidden>
        {[...'MTWTFSS'].map((d, i) => (
          <Words key={i} size={13} colour="ink-2" style={{ flex: 1, textAlign: 'center' }} maxFontSizeMultiplier={1.4}>
            {d}
          </Words>
        ))}
      </View>
      <GestureDetector gesture={gesture}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
          {width > 0 &&
            cells.map((day, i) => (
              <Cell
                key={day}
                day={day}
                width={width / 7}
                mark={mark}
                row={row}
                kind={inRange(day) ? 'period' : marks.get(day)?.kind}
                later={!inRange(day) && (marks.get(day)?.ahead ?? 0) > 0}
                band={band(day)}
                open={joins(day, day - 1)}
                more={joins(day, day + 1)}
                col={i % 7}
                out={day < first || day > last}
                today={day === today}
                selected={day === selected}
                disabled={day > max}
                onTap={onTap}
              />
            ))}
        </View>
      </GestureDetector>
    </View>
  );
}

type CellProps = {
  day: Day;
  width: number;
  mark: number;
  row: number;
  kind: Kind | undefined;
  later: boolean;
  band: string;
  // The band goes on to the day before, and to the day after.
  open: boolean;
  more: boolean;
  col: number;
  out: boolean;
  today: boolean;
  selected: boolean;
  disabled: boolean;
  onTap: (day: Day) => void;
};

// A drag changes a few days at a time, so the others do not draw again. `onTap` must stay the same function.
const Cell = memo(function Cell({ day, width, mark, row, kind, later, band, open, more, col, out, today, selected, disabled, onTap }: CellProps) {
  const c = useColours();
  const inset = Math.max(1, (width - mark) / 2);
  // A band that goes on in the next week has a square end there.
  const left = open ? (col === 0 ? 6 : 0) : mark / 2;
  const right = more ? (col === 6 ? 6 : 0) : mark / 2;
  const fill = selected ? c.title : kind === 'period' ? c.pink : kind === 'expected' ? c.expect : undefined;
  const ink = selected ? 'surface' : kind === 'period' ? 'on-pink' : kind === 'expected' ? 'title' : kind ? 'teal-ink' : out ? 'ink-2' : 'ink';
  // Later cycles are less sure, so their shapes are lighter. The numbers keep their contrast.
  const faint = later && !selected ? 0.5 : 1;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={long(day) + (kind ? `, ${SAYS[kind]}` : '') + (today ? ', today' : '')}
      accessibilityState={{ selected: selected || band === 'draft', disabled }}
      disabled={disabled}
      onPress={() => onTap(day)}
      style={{ width, height: row, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.45 : 1 }}
    >
      {band !== '' && (
        <View
          style={{
            position: 'absolute',
            top: (row - mark) / 2,
            height: mark,
            left: open && col > 0 ? 0 : inset,
            right: more && col < 6 ? 0 : inset,
            borderTopLeftRadius: left,
            borderBottomLeftRadius: left,
            borderTopRightRadius: right,
            borderBottomRightRadius: right,
            backgroundColor: band === 'draft' ? c.soft : kind === 'ovulation' ? c.ovulation : c.mint,
            opacity: later ? 0.5 : 1,
          }}
        />
      )}
      {fill && <View style={{ position: 'absolute', width: mark, height: mark, borderRadius: mark / 2, backgroundColor: fill, opacity: faint }} />}
      {today && (
        <View
          style={{ position: 'absolute', width: mark + 6, height: mark + 6, borderRadius: mark / 2 + 3, borderWidth: 2, borderColor: c.title }}
        />
      )}
      <Words size={15} weight={today || selected ? 700 : 400} colour={ink} maxFontSizeMultiplier={1.4}>
        {parts(day).d}
      </Words>
    </Pressable>
  );
});
