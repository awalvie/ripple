<script lang="ts">
  import { cycleDays, type Outlook, type Phase } from '../lib/cycle.ts';
  import { days, medium, range, short } from '../lib/day.ts';
  import { app } from '../lib/store.svelte.ts';
  import Sheet from './Sheet.svelte';

  let { out, onclose }: { out: Extract<Outlook, { next: number }>; onclose: () => void } = $props();

  const TEXT: Record<Phase, [string, string]> = {
    menstrual: ['Period', 'Day 1 starts the cycle.'],
    follicular: ['Follicular phase', 'An egg gets ready.'],
    ovulation: ['Likely ovulation', 'An egg is released.'],
    luteal: ['Luteal phase', 'About two weeks.'],
  };
  // The same shapes as in the calendar.
  const SHAPE: Record<Phase, string> = { menstrual: 'k-period', follicular: 'k-follicular', ovulation: 'k-ovulation', luteal: 'k-luteal' };
  const st = $derived(app.stats);
  const over = $derived(out.kind === 'due' || out.kind === 'late');
  const how = $derived.by(() => {
    if (!app.settings.learn) return `Based on the ${days(st.cycleLen)} you set.`;
    if (!st.spread) return `Based on your usual ${days(st.cycleLen)}.`;
    const [min, max] = st.spread;
    const seen = min === max ? days(min) : `${min} to ${days(max)}`;
    return `Based on your last ${st.cycles} cycles: ${seen}.`;
  });
</script>

<Sheet title="This cycle" list {onclose}>
  <ol>
    {#each cycleDays(out) as p (p.phase)}
      {const now = $derived(app.today >= p.from && app.today <= p.to)}
      <li class={{ now }} aria-current={now ? 'step' : undefined}>
        <i class={SHAPE[p.phase]}></i>
        <p><b>{TEXT[p.phase][0]}</b>{#if now}<small>{TEXT[p.phase][1]}</small>{/if}</p>
        <span>{range(p.from, p.to)}</span>
      </li>
    {/each}
    <li class={{ now: over }} aria-current={over ? 'step' : undefined}>
      <i class="k-expected"></i>
      <p><b>Next period</b>{#if out.kind === 'late'}<small>{days(out.late)} late</small>{/if}</p>
      <span>{st.irregular ? 'Around ' : ''}{medium(out.next)}</span>
    </li>
    {#if out.kind !== 'late'}<li>
      <i class="k-expected"></i>
      <p><b>After that</b></p>
      <span>{short(out.next + st.cycleLen)}, {short(out.next + 2 * st.cycleLen)}</span>
    </li>{/if}
  </ol>
  <p class="quiet">{how}{out.kind === 'late' ? '' : ' An estimate.'}</p>
</Sheet>

<style>
  ol {
    list-style: none;
    margin: 0 -8px;
    padding: 0;
  }
  li {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 4px 12px;
    padding: 12px;
    border-radius: var(--r-in);
  }
  @media (max-width: 300px) {
    li {
      flex-wrap: wrap;
    }
    li p {
      flex-basis: calc(100% - 22px);
    }
    span {
      padding-left: 24px;
    }
  }
  .now {
    background: var(--baby-2);
  }
  i {
    flex: none;
    margin: 0 3px;
  }
  .k-ovulation,
  .k-luteal {
    margin: 0;
  }
  li p {
    /* With large text, the date goes under the name. */
    flex: 1 1 min-content;
    min-width: 0;
  }
  b {
    display: block;
    white-space: nowrap;
    font-weight: 700;
    color: var(--title);
    line-height: 1.3;
  }
  small {
    display: block;
    font-size: 0.8125rem;
    line-height: 1.35;
    color: var(--ink-2);
  }
  span {
    flex: none;
    font-size: 0.9375rem;
    font-weight: 600;
  }
</style>
