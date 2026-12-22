import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Circle, G } from 'react-native-svg';
import { segments, type Outlook, type Phase, type Stats } from '../../web/src/lib/cycle.ts';
import { length } from '../../web/src/lib/periods.ts';
import { useColours } from './theme.ts';
import { Words } from './Words.tsx';

const SIZE = 148;
const R = 84;
const LENGTH = 2 * Math.PI * R;
const GAP = 5;
const EASE = Easing.bezier(0.22, 1, 0.36, 1);
const NAMES: Record<Phase, string> = { menstrual: 'Period', follicular: 'Follicular', ovulation: 'Ovulation', luteal: 'Luteal' };

type Props = { outlook: Extract<Outlook, { next: number }>; stats: Stats; saves: number };

export function Wheel({ outlook, stats, saves }: Props) {
  const c = useColours();
  const still = useReducedMotion();
  const total = stats.cycleLen;
  const late = outlook.kind === 'late' ? Math.min(outlook.late, total) : 0;
  const due = outlook.kind === 'due';
  const day = outlook.kind === 'late' ? 0 : Math.min(outlook.day, total);
  const now = outlook.kind === 'late' || due ? null : outlook.phase;
  const angle = due ? 0 : ((late || day - 0.5) / total) * 360;
  const label = late ? `${late} ${late === 1 ? 'day' : 'days'} late` : due ? 'Period due today' : `${now} phase, day ${day} of ${total}`;
  const dash = (n: number) => {
    const on = Math.max((n / total) * LENGTH - GAP, 0.1);
    return [on, LENGTH - on];
  };
  // The phase of today is strong. The others are pale.
  const arc = (phase: Phase) => {
    if (phase === now) return { stroke: c[`phase-${phase}`], opacity: 1 };
    if (phase === 'ovulation') return { stroke: c.ovulation, opacity: 1 };
    if (phase === 'luteal') return { stroke: c.mint, opacity: 1 };
    return { stroke: c[`phase-${phase}`], opacity: 0.5 };
  };

  const turn = useSharedValue(angle);
  const near = useSharedValue(1);
  const far = useSharedValue(1);
  useEffect(() => {
    turn.set(withTiming(angle, { duration: 500, easing: EASE }));
  }, [angle, turn]);
  // A ripple leaves the hand when a period is saved.
  useEffect(() => {
    if (!saves || still) return;
    near.set(0);
    far.set(0);
    near.set(withTiming(1, { duration: 1000, easing: EASE }));
    far.set(withDelay(160, withTiming(1, { duration: 1000, easing: EASE })));
  }, [saves, still, near, far]);

  const hand = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.get()}deg` }] }));
  const ring1 = useAnimatedStyle(() => ({ opacity: 0.7 * (1 - near.get()), transform: [{ scale: 1 + 2.2 * near.get() }] }));
  const ring2 = useAnimatedStyle(() => ({ opacity: 0.7 * (1 - far.get()), transform: [{ scale: 1 + 2.2 * far.get() }] }));

  // Sizes in the drawing, which is 220 wide.
  const s = SIZE / 220;
  const round = (r: number, stroke: number, colour: string) =>
    ({
      position: 'absolute',
      left: (110 - r - stroke / 2) * s,
      top: (110 - R - r - stroke / 2) * s,
      width: (2 * r + stroke) * s,
      height: (2 * r + stroke) * s,
      borderRadius: SIZE,
      borderWidth: stroke * s,
      borderColor: colour,
    }) as const;
  const strong = late ? 'amber-ink' : 'title';
  const plain = late ? 'amber-ink' : 'ink-2';

  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label} style={{ width: SIZE, height: SIZE }}>
      <Svg width={SIZE} height={SIZE} viewBox="0 0 220 220">
        <G transform="rotate(-90 110 110)" fill="none" strokeWidth={26}>
          {segments(total, Math.min(length(outlook.last), total)).map((seg) => (
            <Circle key={seg.from} cx={110} cy={110} r={R} strokeDasharray={dash(seg.days)} strokeDashoffset={(-seg.from / total) * LENGTH} {...arc(seg.phase)} />
          ))}
          {late > 0 && <Circle cx={110} cy={110} r={R} strokeDasharray={dash(late)} stroke={c['amber-ink']} />}
        </G>
      </Svg>
      <Animated.View style={[{ position: 'absolute', width: SIZE, height: SIZE }, hand]}>
        <Animated.View style={[round(16, 4, c.pink), ring1]} />
        <Animated.View style={[round(16, 4, c.pink), ring2]} />
        <View style={[round(16, 6, c[strong]), { backgroundColor: c.surface }]} />
      </Animated.View>
      <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' }}>
        <Words size={late ? 44 : 20} weight={700} colour={strong} maxFontSizeMultiplier={1.15} style={{ lineHeight: late ? 46 : 24 }}>
          {late || (due ? 'Due' : `Day ${day}`)}
        </Words>
        <Words size={13} weight={600} colour={plain} maxFontSizeMultiplier={1.15}>
          {late ? (late === 1 ? 'day late' : 'days late') : due ? 'today' : now && NAMES[now]}
        </Words>
      </View>
    </View>
  );
}
