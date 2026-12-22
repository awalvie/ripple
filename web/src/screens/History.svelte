<script lang="ts">
  import Icon from '../components/Icon.svelte';
  import Page from '../components/Page.svelte';
  import Sheet from '../components/Sheet.svelte';
  import { gap } from '../lib/cycle.ts';
  import { days, parts, range, short } from '../lib/day.ts';
  import { guessed, lastDay, runs, type Period } from '../lib/periods.ts';
  import { app } from '../lib/store.svelte.ts';

  let { back }: { back: string } = $props();
  let open = $state<Period | null>(null);

  const years = $derived.by(() => {
    const out: { year: number; rows: { p: Period; name: string; text: string; bleed: number; known: number; whole: number }[] }[] = [];
    app.periods.forEach((p, i) => {
      const next = app.periods[i + 1];
      const running = !next && runs(p, app.today);
      const soFar = Math.max(1, app.today - p.start + 1);
      const bleed = running ? soFar : p.end - p.start + 1;
      // The cycle that starts with this period. The last one still runs, unless it is too old to count.
      const cycle = next ? gap(p, next) : app.outlook.kind === 'stale' ? null : soFar;
      let text = guessed(p, app.today) ? `About ${days(bleed)}` : days(bleed);
      if (next) text += ` · cycle ${cycle === null ? '-' : days(cycle)}`;
      else if (running) text = `Day ${soFar} of this cycle`;
      else if (cycle !== null) text += ` · day ${cycle} of this cycle`;
      const known = Math.max(cycle ?? 0, bleed);
      const whole = next && cycle !== null ? known : Math.max(known, app.stats.cycleLen);
      const name = running ? `Since ${short(p.start)}` : range(p.start, p.end);
      const year = parts(p.start).y;
      if (out.at(-1)?.year !== year) out.push({ year, rows: [] });
      out.at(-1)!.rows.push({ p, name, text, bleed, known, whole });
    });
    return out.map((g) => ({ ...g, rows: g.rows.reverse() })).reverse();
  });

  const spread = $derived.by(() => {
    const [min, max] = app.stats.spread ?? [0, 0];
    return min === max ? '' : `${min} to ${max}`;
  });
  const longest = $derived(Math.max(...years.flatMap((y) => y.rows.map((r) => r.whole))));

  function edit(p: Period) {
    app.edit(p, location.hash);
    location.hash = '';
  }
  function remove(p: Period) {
    open = null;
    app.dialog = { kind: 'remove', period: p };
  }
</script>

{#snippet share()}
  <button class="btn soft small" type="button" aria-label="Share a summary" onclick={() => app.openShare()}>Share</button>
{/snippet}

<Page title="History" {back} empty={!app.periods.length} action={app.periods.length ? share : undefined}>
  {#if app.periods.length === 0}
    <div class="none">
      <svg aria-hidden="true" width="168" height="168" viewBox="0 0 168 168">
        <circle cx="84" cy="84" r="82" /><circle cx="84" cy="84" r="56" /><circle cx="84" cy="84" r="32" /><circle class="drop" cx="84" cy="84" r="12" />
      </svg>
      <p>No periods yet</p>
      <a class="btn soft small home" href="#/">Log one</a>
    </div>
  {:else}
    <!-- It is also the key to the bars below. -->
    <section class="usual" aria-label="Your cycle">
      <h2>{app.stats.estimate ? 'Your usual cycle' : 'Your average cycle'}</h2>
      <span class="bar" aria-hidden="true" style:--bleed="{(app.stats.periodLen / app.stats.cycleLen) * 100}%" style:--known="100%"></span>
      <dl>
        <div><dt>Period</dt><dd>{days(app.stats.periodLen)}</dd></div>
        <div>
          <dt>Cycle</dt><dd>{days(app.stats.cycleLen)}</dd>
          {#if spread}<dd class="range">{spread}</dd>{/if}
        </div>
      </dl>
    </section>
    {#each years as g (g.year)}
      <section aria-label={String(g.year)}>
        {#if years.length > 1}<h2>{g.year}</h2>{/if}
        <div class="card rows">
          {#each g.rows as { p, name, text, bleed, known, whole } (p.start)}
            <button class="row" type="button" onclick={() => (open = p)}>
              <span class="text"><b>{name}</b><small>{text}</small>
                <span class="bar" aria-hidden="true" style:width="{(whole / longest) * 100}%" style:--bleed="{(bleed / whole) * 100}%" style:--known="{(known / whole) * 100}%"></span>
              </span>
              <Icon name="next" size={18} />
            </button>
          {/each}
        </div>
      </section>
    {/each}
    <p class="quiet" data-uicheck-prose>
      Based on your last 6 cycles
    </p>
  {/if}
</Page>

{#if open}
  {const p = $derived(open)}
  <Sheet title={runs(p, app.today) ? `Since ${short(p.start)}` : range(p.start, lastDay(p, app.today))} onclose={() => (open = null)}>
    <button class="btn soft" type="button" onclick={() => edit(p)}>Edit dates</button>
    <button class="btn soft" type="button" onclick={() => remove(p)}>Remove</button>
  </Sheet>
{/if}

<style>
  .usual {
    padding: 20px;
    border-radius: var(--r-hero);
    background: var(--baby);
    color: var(--title);
  }
  .usual h2 {
    font-size: 1.125rem;
    padding: 0;
  }
  .usual .bar {
    height: 16px;
    margin: 12px 0;
    border-radius: 8px;
    --gap: var(--baby);
  }
  dl {
    display: flex;
    justify-content: space-between;
    gap: 16px;
  }
  dl div + div {
    text-align: right;
  }
  dt {
    font-size: 0.8125rem;
  }
  dd {
    font-size: 1.25rem;
    font-weight: 700;
    line-height: 1.2;
  }
  .range {
    font-size: 0.8125rem;
    font-weight: 600;
  }
  h2 {
    font-size: 0.9375rem;
    padding: 4px 20px 8px;
  }
  .quiet {
    padding: 0 20px;
  }
  /* A pink part for the period, then the rest of the cycle, then a pale part for days to come or not known. All bars share one scale. */
  .bar {
    display: block;
    height: 8px;
    margin-top: 8px;
    border-radius: 4px;
    background: linear-gradient(
      to right,
      var(--phase-menstrual) var(--bleed),
      var(--gap, var(--surface)) var(--bleed) calc(var(--bleed) + 2px),
      var(--rest) calc(var(--bleed) + 2px) max(var(--known), calc(var(--bleed) + 2px)),
      var(--line) max(var(--known), calc(var(--bleed) + 2px))
    );
  }
  .none {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 20px;
    padding-bottom: 64px;
    text-align: center;
    font-size: 1.0625rem;
    font-weight: 600;
    color: var(--title);
  }
  .none p {
    max-width: 28ch;
  }
  .none circle {
    fill: var(--baby);
    fill-opacity: 0.45;
    stroke: var(--step);
    stroke-width: 1.5;
    transform-origin: center;
    animation: spread 0.9s var(--ease) backwards;
  }
  .none circle:nth-child(2) {
    animation-delay: 0.08s;
  }
  .none circle:nth-child(1) {
    animation-delay: 0.16s;
  }
  @keyframes spread {
    from {
      transform: scale(0.4);
      opacity: 0;
    }
  }
  .none .drop {
    fill: var(--pink);
    fill-opacity: 1;
    stroke: none;
  }
  .home {
    display: grid;
    place-items: center;
    text-decoration: none;
  }
</style>
