<script lang="ts">
  import { gap, justEnded } from '../lib/cycle.ts';
  import { tick } from 'svelte';
  import { days, long, medium, parts, range, short, weeks, type Day } from '../lib/day.ts';
  import { anchorOf, guessed, lastDay, periodOn, runs } from '../lib/periods.ts';
  import { goBack } from '../lib/nav.ts';
  import { settle } from '../lib/focus.ts';
  import { app } from '../lib/store.svelte.ts';
  import Calendar from '../components/Calendar.svelte';
  import Hero from '../components/Hero.svelte';
  import Icon from '../components/Icon.svelte';
  import Snack from '../components/Snack.svelte';

  const monthOf = (day: Day) => ({ y: parts(day).y, m: parts(day).m });
  let view = $state(monthOf(app.draft?.end ?? app.today));
  let selected = $state<Day | null>(null);
  let picking = $state(false);
  let calendar: HTMLElement;
  let scroll: HTMLElement;
  let dock: HTMLElement;
  let overflows = $state(false);

  // Watch the parts too: the content can grow while the box stays the same.
  $effect(() => {
    const check = () => (overflows =
        scroll.scrollHeight > scroll.clientHeight + 1 || document.documentElement.scrollHeight > innerHeight + 1);
    const watch = new ResizeObserver(check);
    for (const el of [scroll, ...scroll.children]) watch.observe(el);
    return () => watch.disconnect();
  });

  const out = $derived(app.outlook);
  const draft = $derived(app.draft);
  const away = $derived(view.y !== parts(app.today).y || view.m !== parts(app.today).m);
  const period = $derived(selected === null ? undefined : periodOn(app.periods, selected));
  const what = $derived.by(() => {
    if (selected === null) return '';
    if (period && selected <= app.today) return `Period, day ${selected - period.start + 1}`;
    const kind = app.marks.get(selected)?.kind;
    if (kind === 'expected') return 'Period expected';
    if (kind === 'ovulation') return 'Likely ovulation';
    if (kind === 'luteal') return 'Luteal phase';
    if ('last' in out && out.kind !== 'stale' && selected > out.last.end && selected < out.next) return 'Follicular phase';
    if (selected <= app.today) {
      const next = app.periods.findIndex((p) => p.start > selected!);
      const known = next > 0 && gap(app.periods[next - 1], app.periods[next]!) !== null;
      return known ? 'Follicular phase' : 'Nothing logged';
    }
    if (!('phase' in out)) return 'No estimate yet';
    return selected > lastMark ? 'Too far ahead to say' : 'Nothing expected';
  });

  // The days of the period being edited show as the draft has them, not as they were saved.
  const shown = $derived.by(() => {
    const old = draft && app.periods.find((p) => p.start === draft.replace);
    return old ? new Map([...app.marks].filter(([day]) => day < old.start || day > old.end)) : app.marks;
  });
  const lastMark = $derived(Math.max(...app.marks.keys()));
  const beyond = $derived('phase' in out && weeks(view.y, view.m)[0] > lastMark);

  // A kind is `later` if all its days in this month belong to later cycles.
  // Only the marks in this month.
  const legend = $derived.by(() => {
    const [from, to] = weeks(view.y, view.m);
    const used = new Map<string, boolean>();
    for (const [day, m] of app.marks) if (day >= from && day <= to) used.set(m.kind, m.ahead > 0 && (used.get(m.kind) ?? true));
    const all = [['period', 'Period'], ['expected', 'Expected'], ['ovulation', 'Ovulation'], ['luteal', 'Luteal']] as const;
    return all.filter(([kind]) => used.has(kind)).map(([kind, name]) => ({ kind, name, later: used.get(kind) }));
  });

  const moved = $derived.by(() => {
    const old = draft && app.periods.find((p) => p.start === draft.replace);
    return old && draft && (draft.end < old.start || draft.start > old.end);
  });

  let before = $state<typeof app.draft>(null);
  let dragging = $state(false);

  // Changes the month only if the day is not on screen, then scrolls it clear of the card below.
  async function show(day: Day) {
    const [from, to] = weeks(view.y, view.m);
    if (day < from || day > to) view = monthOf(day);
    await tick();
    calendar.querySelector(`[data-day="${day}"]`)?.scrollIntoView({ block: 'nearest' });
  }

  function ondrag(from: Day, to: Day) {
    if (!dragging) {
      dragging = true;
      before = app.draft;
      selected = null;
      picking = false;
    }
    // A drag from inside a range moves one end of it. The range being edited comes before the saved ones.
    const inside = before && from >= before.start && from <= before.end;
    const saved = inside ? undefined : periodOn(app.periods, from);
    const same = inside || (saved && saved.start === before?.replace);
    const base = same ? before : saved && { start: saved.start, end: lastDay(saved, app.today) };
    const open = same ? before!.open : saved ? runs(saved, app.today) : false;
    const replace = (same ? undefined : saved?.start) ?? before?.replace ?? null;
    app.setDraft(base ? anchorOf(base, from, to) : from, to, replace, open);
  }
  function ondrop(from: Day | null) {
    dragging = false;
    if (from === null) {
      app.draft = before;
      return;
    }
    if (!app.settings.dragged) app.set('dragged', true);
    if (app.draft) void show(app.draft.end);
  }
  function ontap(day: Day) {
    if (picking) {
      if (day > app.today) return;
      picking = false;
      app.start(day);
      return;
    }
    if (draft) {
      // A tap moves the end that is nearer.
      const start = day < draft.start || day - draft.start < draft.end - day;
      app.setDraft(start ? draft.end : draft.start, day, draft.replace, draft.open);
      void show(day);
      return;
    }
    selected = selected === day ? null : day;
    if (selected !== null) void show(day);
  }
  function pick() {
    selected = null;
    picking = true;
    void settle();
    calendar.scrollIntoView({ block: 'nearest' });
  }
  function edit() {
    if (!period) return;
    app.edit(period);
    selected = null;
    if (app.draft) void show(app.draft.end);
    void tick().then(() => dock.querySelector<HTMLElement>('.info')?.focus({ preventScroll: true }));
  }
  // Moves one end of the range by a day.
  function nudge(end: 'start' | 'end', by: number) {
    if (!draft) return;
    const start = end === 'start' ? draft.start + by : draft.start;
    const stop = end === 'end' ? draft.end + by : draft.end;
    app.setDraft(end === 'start' ? stop : start, end === 'start' ? start : stop, draft.replace, draft.open);
    void show(end === 'start' ? app.draft!.start : app.draft!.end);
  }
  // The button changes under the finger, so the second tap of a double tap does nothing.
  let acted = -Infinity;
  const act = (fn: () => void) => () => {
    if (performance.now() - acted < 400) return;
    acted = performance.now();
    selected = null;
    view = monthOf(app.today);
    fn();
    void settle();
  };
  // Leaves the edit, for History if it began there.
  function leave(fn: () => void) {
    const back = draft?.back;
    fn();
    if (back && !app.dialog && !app.draft) goBack(back);
    else void settle();
  }
  const cancel = () => leave(() => (app.draft = null));
  async function shut() {
    const day = selected;
    selected = null;
    await tick();
    calendar.querySelector<HTMLElement>(`[data-day="${day}"]`)?.focus({ preventScroll: true });
  }
  function key(e: KeyboardEvent) {
    if (e.key !== 'Escape' || app.dialog || dragging) return;
    if (draft) cancel();
    else if (picking) {
      picking = false;
      void settle();
    } else if (selected !== null) void shut();
  }
</script>

{#snippet end(name: string, which: 'start' | 'end', day: Day, less: boolean, more: boolean)}
  <div class="end" role="group" aria-label={name}>
    <span>{name}</span>
    <div class="by">
    <button class="round" type="button" aria-label="{name}: one day earlier" disabled={!less} onclick={() => nudge(which, -1)}>
      <Icon name="back" />
    </button>
    <output aria-live="polite">{which === 'end' && draft?.open ? 'Still going' : medium(day)}</output>
    <button class="round" type="button" aria-label="{name}: one day later" disabled={!more} onclick={() => nudge(which, 1)}>
      <Icon name="next" />
    </button>
    </div>
  </div>
{/snippet}

<svelte:window onkeydown={key} />

<div class={['screen home', { editing: draft && (!dragging || before) }]}>
  <header>
    <h1>Ripple</h1>
    <nav aria-label="More">
      <a class="round" href="#/history" aria-label="History"><Icon name="history" size={24} /></a>
      <a class="round" href="#/settings" aria-label="Settings"><Icon name="gear" size={24} /></a>
    </nav>
  </header>

  <main class="scroll" bind:this={scroll}>
    <div class="side">
      <Hero />
      {#if app.calendarOld && app.settings.calendar}
        <div class="card nudge">
          <p>Reminders changed</p>
          <button class="btn soft small" type="button" onclick={() => app.addToCalendar(true)}>Update</button>
        </div>
      {/if}
    </div>

    <section class="card month" bind:this={calendar} aria-label="Calendar">
      <Calendar today={app.today} marks={shown} range={draft} {selected} max={picking ? app.today : undefined} pan={overflows} bind:view {ontap} {ondrag} {ondrop} />
      {#if !away && !app.settings.dragged && !draft && !picking}
        <p class="hint">Drag to log a period</p>
      {/if}
      {#if beyond}<p class="hint">Too far ahead to predict</p>{/if}
      {#if legend.length && (!draft || dragging)}
        <ul class="legend" aria-label="Key">
          {#each legend as { kind, name, later } (kind)}<li><i class={[`k-${kind}`, { later }]}></i>{#if kind === 'ovulation'}<span class="sr">Likely</span>{/if}{name}</li>{/each}
        </ul>
      {/if}
    </section>
  </main>

  <section class="dock" aria-label="Log a period" bind:this={dock}>
    {#if !draft}<Snack />{/if}
    {#if draft && dragging && !before}
      <!-- Keep the dock's height during a drag, so the calendar does not move under the finger. -->
      <p class="live">
        {range(draft.start, draft.end)} · {days(draft.end - draft.start + 1)}
        {#if draft.note}<small>{draft.note}</small>{/if}
      </p>
    {:else if draft}
      {const n = $derived(draft.end - draft.start + 1)}
      {const max = $derived(app.maxDays(draft.replace))}
      <div class="card info" tabindex="-1">
        <p class="top"><b>{draft.replace === null ? 'New period' : moved ? 'Move the period here' : 'Edit dates'}</b><span aria-live="polite">{days(n)}</span></p>
        {#if draft.note}<p class="warn" role="status">{draft.note}</p>{/if}
        <div class="ends">
          {@render end('First day', 'start', draft.start, n < max, n > 1)}
          {@render end('Last day', 'end', draft.end, n > 1, n < max && draft.end < app.today)}
        </div>
      </div>
      <div class="dock-row">
        <button class="btn soft" type="button" onclick={cancel}>Cancel</button>
        <button class="btn grow" type="button" onclick={() => leave(() => app.saveDraft())}>Save {days(n)}</button>
      </div>
    {:else if picking}
      <div class="dock-row pick">
        <p>Tap the first day</p>
        <button class="btn soft small" type="button" onclick={() => ((picking = false), void settle())}>Cancel</button>
      </div>
    {:else}
      {#if selected !== null}
        <div class="card info" tabindex="-1">
          <div class="line">
            <div aria-live="polite">
              <p class="quiet">{long(selected)}</p>
              <p class="big">{what}</p>
              {#if period && guessed(period, app.today)}<p class="quiet">Last day is a guess</p>{/if}
            </div>
            <button class="shut" type="button" aria-label="Close" onclick={shut}><Icon name="close" /></button>
          </div>
          {#if period}
            <div class="dock-row">
              <button class="btn soft small grow" type="button" onclick={edit}>Edit dates</button>
              <button class="btn soft small grow" type="button" onclick={() => (app.dialog = { kind: 'remove', period: period! })}>Remove</button>
            </div>
          {:else if selected <= app.today}
            {const day = $derived(selected)}
            <button class="btn soft small" type="button" onclick={() => (app.start(day), (selected = null), void settle())}>Period started this day</button>
          {/if}
        </div>
      {:else if away}
        <button class="btn soft" type="button" onclick={() => ((view = monthOf(app.today)), void settle())}>Back to today</button>
      {:else if out.kind === 'late' || out.kind === 'stale'}
        <div class="dock-row">
          <button class="btn soft" type="button" onclick={pick}>Started earlier</button>
          <button class="btn grow" type="button" onclick={act(() => app.start(app.today))}>Period started today</button>
        </div>
      {:else if out.kind === 'period' && !out.last.auto && out.last.end === app.today}
        <button class="btn soft" type="button" onclick={act(() => app.goOn())}>Period still going</button>
      {:else if out.kind === 'period'}
        <button class="btn" type="button" onclick={act(() => app.endToday('Period ended today'))}>Period ended today</button>
      {:else if out.kind !== 'none' && justEnded(out.last, app.today)}
        <button class="btn soft" type="button" onclick={act(() => app.goOn())}>Period still going</button>
      {:else}
        <button class="btn" type="button" onclick={act(() => app.start(app.today))}>Period started today</button>
      {/if}
    {/if}
  </section>
</div>

<style>
  header {
    justify-content: space-between;
    padding-left: 20px !important;
  }
  nav {
    display: flex;
    gap: 8px;
  }
  .side {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  /* Tall phones have room for more space. */
  @media (max-width: 859px) and (min-height: 780px) {
    .scroll {
      gap: 20px;
    }
    .month {
      padding-block: 16px 20px !important;
    }
    .legend {
      padding-top: 20px !important;
    }
  }
  /* Below laptop width the month and the dates need the room. */
  @media (max-width: 859px) {
    .editing .side {
      display: none;
    }
  }
  .nudge {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 12px 16px;
    font-weight: 600;
  }
  .month {
    padding: 12px 12px 16px;
  }
  .hint {
    padding-top: 8px;
    font-size: 0.8125rem;
    font-weight: 600;
    color: var(--title);
    text-align: center;
  }
  .legend {
    list-style: none;
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 8px 14px;
    white-space: nowrap;
    padding-top: 12px;
    font-size: 0.8125rem;
    color: var(--ink-2);
  }
  @media (max-width: 419px) {
    .legend {
      column-gap: 8px;
    }
    .legend li {
      gap: 4px !important;
    }
  }
  @media (max-width: 369px) {
    .legend {
      display: grid;
      grid-template-columns: auto auto;
      column-gap: 24px;
    }
  }
  .legend li {
    position: relative;
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .info {
    animation: lift 0.18s var(--ease);
    padding: 12px 16px 16px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  @keyframes lift {
    from {
      opacity: 0;
      transform: translateY(10px);
    }
  }
  .line {
    display: flex;
    justify-content: space-between;
    gap: 12px;
  }
  .shut {
    flex: none;
    width: 44px;
    height: 44px;
    margin: -4px -6px 0 0;
    display: grid;
    place-items: center;
    color: var(--ink-2);
    border-radius: 50%;
  }
  .shut:active {
    background: var(--soft);
  }
  .big {
    font-size: 1.0625rem;
    font-weight: 700;
    color: var(--title);
  }
  .warn {
    font-size: 0.8125rem;
    font-weight: 600;
    color: var(--amber-ink);
  }
  .top {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    padding: 0 4px;
    font-size: 1.0625rem;
    font-weight: 600;
  }
  .top b {
    font-weight: 700;
    color: var(--title);
  }
  .ends {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .end {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    padding-left: 4px;
  }
  .by {
    display: flex;
    align-items: center;
    gap: inherit;
    margin-left: auto;
  }
  .end span {
    flex: 1;
    white-space: nowrap;
    font-weight: 600;
    color: var(--ink-2);
  }
  .end output {
    min-width: 92px;
    text-align: center;
    font-weight: 700;
    white-space: nowrap;
  }
  .round:disabled {
    opacity: 0.4;
    cursor: default;
  }
  .grow {
    flex: 1;
  }
  @media (max-width: 380px) {
    .dock-row .btn:not(.small) {
      flex: 1 0 auto;
    }
  }
  @media (max-width: 300px) {
    header {
      padding-inline: 12px !important;
      gap: 8px !important;
    }
    h1 {
      font-size: 1.375rem !important;
    }
    .dock-row .btn:not(.small) {
      flex: 1 1 100%;
      white-space: normal !important;
    }
    .month {
      margin-inline: -12px;
      padding-inline: 4px;
    }
    .end output {
      min-width: 0 !important;
      white-space: normal !important;
      flex: 1;
    }
    .end {
      flex-wrap: wrap;
    }
    .end span {
      flex: 1 0 100%;
    }
  }
  @media (max-width: 359px), (min-width: 640px) and (max-width: 859px) and (max-height: 480px) {
    .end {
      gap: 4px;
    }
    .end output {
      min-width: 80px;
      font-size: 0.875rem;
    }
  }
  .dock-row .btn:not(.small) {
    padding: 8px 12px;
    white-space: nowrap;
  }
  .dock-row .btn:not(.grow):not(.small) {
    font-size: 0.9375rem;
  }
  .live {
    min-height: 56px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    font-size: 1.0625rem;
    font-weight: 700;
    line-height: 1.25;
    color: var(--title);
  }
  .live small {
    font-size: 0.8125rem;
    font-weight: 600;
    color: var(--amber-ink);
  }
  .pick {
    align-items: center;
    justify-content: space-between;
    min-height: 56px;
    font-size: 1rem;
    font-weight: 600;
    color: var(--title);
  }

  /* Tablets: the controls stay close to the month. */
  @media (min-width: 600px) and (max-width: 859px) and (min-height: 481px) {
    .scroll {
      flex: 0 1 auto;
    }
  }

  /* Wide screens, and phones on their side: the answer and the actions on the left, the month on the right. */
  @media (min-width: 860px), (min-width: 640px) and (max-height: 480px) {
    .home {
      max-width: 920px;
      height: auto;
      display: grid;
      grid-template: 'head head' auto 'side month' auto 'dock month' 1fr / minmax(0, 1fr) minmax(0, 1.1fr);
      column-gap: 24px;
      padding: var(--top) var(--edge) 32px;
      align-items: start;
    }
    header {
      grid-area: head;
      padding: 12px 0 0 4px !important;
    }
    .scroll {
      display: contents;
    }
    .side {
      grid-area: side;
      padding-top: 12px;
    }
    .month {
      grid-area: month;
      margin-top: 12px;
      padding: 20px 20px 20px;
    }
    .dock {
      grid-area: dock;
      padding: 16px 0 0;
    }
    /* If the buttons do not fit on one row, the main one is on top. */
    .dock-row {
      flex-wrap: wrap-reverse;
    }
  }
</style>
