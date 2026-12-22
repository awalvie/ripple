<script lang="ts">
  import { days, medium, short, whole } from '../lib/day.ts';
  import { app } from '../lib/store.svelte.ts';
  import Icon from './Icon.svelte';
  import Wheel from './Wheel.svelte';

  const out = $derived(app.outlook);
  // Dates that can be days off.
  const rough = $derived(app.stats.irregular || app.stats.estimate);
  const ended = $derived(out.kind === 'period' && !out.last.auto && out.last.end === app.today);
  const usual = $derived.by(() => {
    if (!app.stats.spread) return `Your cycle: ${days(app.stats.cycleLen)}`;
    const [min, max] = app.stats.spread;
    return `Your cycles: ${min === max ? '' : `${min} to `}${days(max)}`;
  });
</script>

{#if out.kind === 'none'}
  <section class="hero note" aria-label="Your cycle">
    <p>Log your first period to see when the next one is due.</p>
  </section>
{:else if out.kind === 'stale'}
  <section class="hero note" aria-label="Your cycle">
    <h2>No period logged since {whole(short(out.last.start))}</h2>
    <p class="small">Not usual for you? Ask a doctor.</p>
  </section>
{:else}
  <section class={["hero", { late: out.kind === "late" }]} aria-label="Your cycle">
    <div class="main">
      <Wheel outlook={out} stats={app.stats} ripple={app.saves} />
      <div class="words">
        {#if out.kind === 'late'}
          <h2>Expected {whole(medium(out.next))}</h2>
          <p class="more">{usual}</p>
        {:else}
          {#if out.kind === 'period'}
            <h2>{ended ? 'Period ended today' : 'On your period'}</h2>
            <p class="more">{ended ? `It lasted ${days(out.day)}` : `Usually ${days(app.stats.periodLen)}`}</p>
          {:else if out.kind === 'waiting'}
            <h2><span class="big">{whole(days(out.until))}</span> until your period</h2>
            <p class="more">{rough ? 'Around ' : ''}{whole(medium(out.next))}</p>
          {:else}
            <h2>Period due today</h2>
            {#if rough}<p class="more">An estimate</p>{/if}
          {/if}
        {/if}
        <button class="see" type="button" onclick={() => (app.dialog = { kind: 'cycle' })}><span class="sr">See this cycle</span><Icon name="next" size={18} /></button>
      </div>
    </div>
  </section>
{/if}

<style>
  .hero {
    position: relative;
    border-radius: var(--r-hero);
    padding: 20px;
    background: var(--surface);
    box-shadow: var(--shadow);
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  .main {
    display: flex;
    /* With large text, the words go under the wheel. */
    flex-wrap: wrap;
    align-items: center;
    gap: 16px;
    /* Room for the arrow. */
    padding-right: 16px;
  }
  .words {
    flex: 1 1 min-content;
    min-width: 0;
  }
  h2 {
    font-size: 1.375rem;
    line-height: 1.15;
  }
  .more {
    margin-top: 8px;
    color: var(--ink-2);
    font-size: 0.9375rem;
    line-height: 1.3;
  }
  .big {
    display: block;
    font-size: 1.75rem;
    font-weight: 700;
    line-height: 1.1;
  }
  h2:has(.big) {
    font-size: 0.9375rem;
    font-weight: 600;
    line-height: 1.4;
  }
  /* The button covers the card, so the whole card opens the sheet. */
  .see {
    position: absolute;
    inset: 0;
    padding-right: 12px;
    display: flex;
    align-items: center;
    justify-content: flex-end;
    border-radius: inherit;
    color: var(--ink-2);
  }
  @media (max-width: 389px) {
    .main {
      gap: 12px;
    }
    h2 {
      font-size: 1.25rem;
    }
  }
  @media (max-width: 339px) {
    .hero:not(.note) {
      padding: 16px;
    }
    h2 {
      font-size: 1.125rem;
    }
  }
  /* Large text or strong zoom: the words go under the wheel. */
  @media (max-width: 300px) {
    .main {
      flex-direction: column;
      align-items: flex-start;
    }
  }
  @media (min-width: 860px) {
    .main {
      gap: 24px;
    }
    h2 {
      font-size: 1.625rem;
    }
    .big {
      font-size: 2.25rem;
    }
    h2:has(.big) {
      font-size: 1.125rem;
    }
  }
  @media (min-width: 640px) and (max-width: 859px) and (max-height: 480px) {
    .hero:not(.note) {
      padding: 16px;
    }
    .main {
      gap: 12px;
    }
    h2 {
      font-size: 1.125rem;
    }
  }
  .note {
    background: var(--baby);
    color: var(--title);
    padding: 24px;
    font-size: 1.0625rem;
    font-weight: 600;
    gap: 8px;
    box-shadow: none;
  }
  .note h2 {
    font-size: 1.375rem;
    line-height: 1.2;
  }
  .small {
    font-size: 0.9375rem;
    font-weight: 600;
  }
  .late {
    background: var(--amber);
  }
  .late h2,
  .late p,
  .late .see {
    color: var(--amber-ink);
  }
</style>
