<script lang="ts">
  import { length } from '../lib/periods.ts';
  import { segments, type Outlook, type Stats } from '../lib/cycle.ts';

  let { outlook, stats, ripple }: { outlook: Extract<Outlook, { next: number }>; stats: Stats; ripple: number } = $props();

  const R = 84;
  const LENGTH = 2 * Math.PI * R;
  const GAP = 5;

  const late = $derived(outlook.kind === 'late' ? Math.min(outlook.late, stats.cycleLen) : 0);
  const due = $derived(outlook.kind === 'due');
  const day = $derived(outlook.kind === 'late' ? 0 : Math.min(outlook.day, stats.cycleLen));
  const turn = $derived(due ? 0 : ((late || day - 0.5) / stats.cycleLen) * 360);
  const dash = (n: number) => {
    const on = Math.max((n / stats.cycleLen) * LENGTH - GAP, 0.1);
    return `${on} ${LENGTH - on}`;
  };
  const NAMES = { menstrual: 'Period', follicular: 'Follicular', ovulation: 'Ovulation', luteal: 'Luteal' };
  const phase = $derived(outlook.kind === 'late' ? '' : NAMES[outlook.phase]);
  const label = $derived(
    outlook.kind === 'late' ? `${late} ${late === 1 ? 'day' : 'days'} late` : due ? 'Period due today' : `${outlook.phase} phase, day ${day} of ${stats.cycleLen}`,
  );
</script>

<div class={["wheel", { late: late > 0 }]} role="img" aria-label={label}>
  <svg aria-hidden="true" viewBox="0 0 220 220">
    <g transform="rotate(-90 110 110)">
      {#each segments(stats.cycleLen, Math.min(length(outlook.last), stats.cycleLen)) as s (s.from)}
        <circle
          class={["arc", s.phase, { now: outlook.kind !== "late" && !due && s.phase === outlook.phase }]}
          cx="110"
          cy="110"
          r={R}
          stroke-dasharray={dash(s.days)}
          stroke-dashoffset={(-s.from / stats.cycleLen) * LENGTH}
        />
      {/each}
      {#if late}<circle class="arc over" cx="110" cy="110" r={R} stroke-dasharray={dash(late)} />{/if}
    </g>
    <g class="hand" style:transform="rotate({turn}deg)">
      {#key ripple}
        {#if ripple}
          <circle class="ring" cx="110" cy={110 - R} r="16" />
          <circle class="ring second" cx="110" cy={110 - R} r="16" />
        {/if}
      {/key}
      <circle class="dot" cx="110" cy={110 - R} r="16" />
    </g>
  </svg>
  <p aria-hidden="true">
    {#if late}<b class="count">{late}</b>{late === 1 ? 'day late' : 'days late'}
    {:else if due}<b>Due</b>today
    {:else}<b>Day {day}</b>{phase}{/if}
  </p>
</div>

<style>
  .wheel {
    position: relative;
    flex: none;
    width: 148px;
    height: 148px;
    color: var(--title);
  }
  svg {
    display: block;
    overflow: visible;
  }
  @media (max-width: 389px) {
    .wheel {
      width: 128px;
      height: 128px;
    }
  }
  @media (max-width: 339px) {
    .wheel {
      width: 104px;
      height: 104px;
    }
    b:not(.count) {
      font-size: min(1rem, 18.4px) !important;
    }
    .count {
      font-size: min(2.25rem, 41.4px) !important;
    }
  }
  @media (min-width: 860px) {
    .wheel {
      width: 176px;
      height: 176px;
    }
  }
  @media (min-width: 640px) and (max-width: 859px) and (max-height: 480px) {
    .wheel {
      width: 112px;
      height: 112px;
    }
    b:not(.count) {
      font-size: min(1.0625rem, 19.55px) !important;
    }
  }
  .arc {
    fill: none;
    stroke-width: 26;
    opacity: 0.5;
    transition: opacity 0.3s;
  }
  .now,
  .over {
    opacity: 1;
  }
  .ovulation:not(.now) {
    stroke: var(--ovulation);
    opacity: 1;
  }
  .luteal:not(.now) {
    stroke: var(--mint);
    opacity: 1;
  }
  .now {
    opacity: 1;
  }
  .menstrual {
    stroke: var(--phase-menstrual);
  }
  .follicular {
    stroke: var(--phase-follicular);
  }
  .ovulation {
    stroke: var(--phase-ovulation);
  }
  .luteal {
    stroke: var(--phase-luteal);
  }
  .over {
    stroke: var(--amber-ink);
  }
  .hand {
    transform-origin: 110px 110px;
    transition: transform 0.5s var(--ease);
  }
  .dot {
    fill: var(--surface);
    stroke: currentColor;
    stroke-width: 6;
  }
  .ring {
    fill: none;
    stroke: var(--pink);
    stroke-width: 4;
    transform-box: fill-box;
    transform-origin: center;
    opacity: 0;
    animation: ripple 1s var(--ease);
  }
  .second {
    animation-delay: 0.16s;
  }
  @keyframes ripple {
    from {
      transform: scale(1);
      opacity: 0.7;
    }
    to {
      transform: scale(3.2);
      opacity: 0;
    }
  }
  p {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    font-size: min(0.8125rem, 14.95px);
    font-weight: 600;
    line-height: 1.2;
    color: var(--ink-2);
  }
  b {
    font-size: min(1.25rem, 23px);
    font-weight: 700;
    line-height: 1.1;
    color: var(--title);
  }
  .late,
  .late p,
  .late b {
    color: var(--amber-ink);
  }
  .count {
    font-size: min(2.75rem, 50.6px);
    line-height: 1;
  }
</style>
