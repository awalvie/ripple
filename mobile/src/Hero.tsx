import { View } from 'react-native';
import { days, medium, short, whole } from '../../web/src/lib/day.ts';
import type { Ripple } from './store.ts';
import { useColours } from './theme.ts';
import { Wheel } from './Wheel.tsx';
import { Words } from './Words.tsx';

export function Hero({ app }: { app: Ripple }) {
  const c = useColours();
  const { outlook: out, stats } = app;
  const card = { borderRadius: 28, padding: 20 } as const;

  if (out.kind === 'none' || out.kind === 'stale') {
    return (
      <View style={[card, { backgroundColor: c.baby, padding: 24, gap: 8 }]}>
        {out.kind === 'none' ? (
          <Words size={17} weight={600} colour="title">
            Log your first period to see when the next one is due.
          </Words>
        ) : (
          <>
            <Words size={22} weight={700} colour="title">
              No period logged since {whole(short(out.last.start))}
            </Words>
            <Words size={15} weight={600} colour="title">
              Not usual for you? Ask a doctor.
            </Words>
          </>
        )}
      </View>
    );
  }

  // Dates that can be days off.
  const rough = stats.irregular || stats.estimate;
  let title = '';
  let more = '';
  if (out.kind === 'late') {
    title = `Expected ${whole(medium(out.next))}`;
    const [min, max] = stats.spread ?? [stats.cycleLen, stats.cycleLen];
    more = `${stats.spread ? 'Your cycles' : 'Your cycle'}: ${min === max ? '' : `${min} to `}${days(max)}`;
  } else if (out.kind === 'period') {
    const ended = !out.last.auto && out.last.end === app.today;
    title = ended ? 'Period ended today' : 'On your period';
    more = ended ? `It lasted ${days(out.day)}` : `Usually ${days(stats.periodLen)}`;
  } else if (out.kind === 'waiting') {
    title = 'until your period';
    more = `${rough ? 'Around ' : ''}${whole(medium(out.next))}`;
  } else {
    title = 'Period due today';
    if (rough) more = 'An estimate';
  }
  const late = out.kind === 'late';
  const waiting = out.kind === 'waiting';

  return (
    // With large text, the words go under the wheel.
    <View style={[card, { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 16, backgroundColor: late ? c.amber : c.surface }]}>
      <Wheel outlook={out} stats={stats} saves={app.saves} />
      <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 120 }} accessible>
        {waiting && (
          <Words size={28} weight={700} colour="title">
            {whole(days(out.until))}
          </Words>
        )}
        <Words size={waiting ? 15 : 22} weight={waiting ? 600 : 700} colour={late ? 'amber-ink' : 'title'}>
          {title}
        </Words>
        {more !== '' && (
          <Words size={15} colour={late ? 'amber-ink' : 'ink-2'} style={{ marginTop: 8 }}>
            {more}
          </Words>
        )}
      </View>
    </View>
  );
}
