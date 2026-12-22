<script lang="ts">
  import type { Mark } from '../lib/cycle.ts';
  import { fromYMD, long, monthTitle, parts, weeks, type Day } from '../lib/day.ts';
  import Icon from './Icon.svelte';

  let {
    today,
    marks = new Map(),
    range = null,
    selected = null,
    min = -Infinity,
    max = Infinity,
    pan = false,
    view = $bindable(),
    ontap,
    ondrag,
    ondrop,
  }: {
    today: Day;
    marks?: Map<Day, Mark>;
    range?: { start: Day; end: Day } | null;
    selected?: Day | null;
    min?: Day;
    max?: Day;
    // The page behind has to scroll, so up and down swipes are not drags.
    pan?: boolean;
    view: { y: number; m: number };
    ontap: (day: Day) => void;
    ondrag?: (from: Day, to: Day) => void;
    // `from` is null if the system took over the touch.
    ondrop?: (from: Day | null) => void;
  } = $props();

  const SAYS = { period: 'period', expected: 'period expected', ovulation: 'likely ovulation', luteal: 'luteal phase' };

  const first = $derived(fromYMD(view.y, view.m, 1));
  const last = $derived(fromYMD(view.y, view.m + 1, 0));
  // Whole weeks from Monday, with the days of the months next to this one.
  const [from, to] = $derived(weeks(view.y, view.m));
  const cells = $derived(Array.from({ length: to - from + 1 }, (_, i) => from + i));
  const thisMonth = $derived(today >= first && today <= last);

  let grid: HTMLElement;
  let focus = $state<Day | null>(null);
  // One tab stop for the whole month. Arrow keys move inside it.
  const stop = $derived(
    Math.min(
      max,
      Math.max(
        min,
        focus !== null && cells.includes(focus) ? focus : selected !== null && cells.includes(selected) ? selected : thisMonth ? today : first,
      ),
    ),
  );

  function move(by: number) {
    const p = parts(fromYMD(view.y, view.m + by, 1));
    view = { y: p.y, m: p.m };
  }

  const inRange = (day: Day) => range !== null && day >= range.start && day <= range.end;
  const kind = (day: Day) => (inRange(day) ? 'period' : marks.get(day)?.kind);
  // Days that a band joins: the range being edited, or likely ovulation and the luteal phase after it.
  const band = (day: Day) => {
    if (inRange(day)) return 'draft';
    const k = marks.get(day)?.kind;
    return k === 'ovulation' || k === 'luteal' ? 'cycle' : '';
  };
  const joins = (day: Day, other: Day) => band(day) !== '' && band(day) === band(other);
  const says = (day: Day) => {
    const k = kind(day);
    return long(day) + (k ? `, ${SAYS[k]}` : '');
  };

  let start: Day | null = null;
  let moved = false;
  let touched = -Infinity;

  function dayAt(e: PointerEvent): Day | null {
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-day]');
    return el && grid.contains(el) ? Number(el.dataset.day) : null;
  }
  function down(e: PointerEvent) {
    if (!e.isPrimary || e.button !== 0) return;
    start = dayAt(e);
    moved = false;
    if (start !== null) grid.setPointerCapture(e.pointerId);
  }
  function drag(e: PointerEvent) {
    if (start === null || !ondrag || start > today) return;
    const day = dayAt(e);
    if (day === null || (day === start && !moved)) return;
    moved = true;
    ondrag(start, day);
  }
  function up() {
    if (start === null) return;
    const day = start;
    start = null;
    touched = performance.now();
    if (moved) ondrop?.(day);
    else tap(day);
  }
  function cancel() {
    if (start !== null && moved) ondrop?.(null);
    start = null;
  }
  function tap(day: Day) {
    if (day < min || day > max) return;
    focus = day;
    ontap(day);
  }
  // Keyboards and screen readers send a click with no touch before it.
  function click(day: Day) {
    if (performance.now() - touched > 400) tap(day);
  }

  async function key(e: KeyboardEvent) {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (!step || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    const to = Math.min(max, Math.max(min, stop + step));
    const p = parts(to);
    if (!cells.includes(to)) view = { y: p.y, m: p.m };
    focus = to;
    await Promise.resolve();
    requestAnimationFrame(() => grid.querySelector<HTMLElement>(`[data-day="${to}"]`)?.focus());
  }
</script>

<div class="top">
  <button class="arrow" type="button" aria-label="Previous month" disabled={first <= min} onclick={() => move(-1)}><Icon name="back" /></button>
  <h2 aria-live="polite">{monthTitle(view.y, view.m)}</h2>
  <button class="arrow" type="button" aria-label="Next month" disabled={last >= max} onclick={() => move(1)}><Icon name="next" /></button>
</div>
<div class="week" aria-hidden="true">
  {#each 'MTWTFSS' as d, i (i)}<span>{d}</span>{/each}
</div>
<!-- The buttons inside take the keyboard. The grid only watches drags. -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
  class={['grid', { pan }]}
  bind:this={grid}
  onpointerdown={down}
  onpointermove={drag}
  onpointerup={up}
  onpointercancel={cancel}
  onkeydown={key}
>
  {#each cells as day, i (day)}
    {const k = $derived(kind(day))}
    <button
      type="button"
      data-day={day}
      data-kind={k}
      data-ahead={inRange(day) ? 0 : (marks.get(day)?.ahead ?? 0)}
      class={{
        out: day < first || day > last,
        today: day === today,
        selected: day === selected,
        band: band(day) !== '',
        draft: inRange(day),
        open: joins(day, day - 1),
        more: joins(day, day + 1),
        first: i % 7 === 0,
        last: i % 7 === 6,
      }}
      tabindex={day === stop ? 0 : -1}
      aria-label={says(day)}
      aria-current={day === today ? 'date' : undefined}
      aria-pressed={day === selected || inRange(day)}
      disabled={day < min || day > max}
      onclick={() => click(day)}><span>{parts(day).d}</span></button
    >
  {/each}
</div>

<style>
  .top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 0 4px;
  }
  h2 {
    font-size: 1.125rem;
    line-height: 1.2;
  }
  .arrow {
    width: 44px;
    height: 44px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    color: var(--title);
  }
  .arrow:active {
    background: var(--soft);
  }
  @media (hover: hover) {
    .arrow:hover {
      background: var(--soft);
      }
  }
  .arrow:disabled {
    opacity: 0.3;
    background: none;
    cursor: default;
  }
  .week,
  .grid {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    text-align: center;
  }
  .week {
    font-size: 0.8125rem;
    color: var(--ink-2);
    padding-bottom: 4px;
  }
  /* The marks are smaller than the cells, so the gaps between them match and a finger still has the whole cell. */
  .grid {
    --mark: 36px;
    --row: 48px;
    touch-action: none;
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
  }
  .grid.pan {
    touch-action: pan-y;
  }
  .grid button {
    height: var(--row);
    padding: 0;
    display: grid;
    place-items: center;
    touch-action: inherit;
  }
  .grid button:focus-visible {
    outline: none;
  }
  .grid button:focus-visible span {
    outline: 3px solid var(--title);
    outline-offset: 2px;
  }
  span {
    line-height: 1.2;
  }
  .grid span {
    width: min(var(--mark), calc(100% - 2px));
    aspect-ratio: 1;
    border-radius: 50%;
    font-size: min(0.9375rem, calc(var(--mark) * 0.6));
    display: grid;
    place-items: center;
  }
  .grid button:active:not(:disabled, [data-kind]) span {
    background: var(--soft);
  }
  @media (hover: hover) {
    .grid button:hover:not(:disabled, [data-kind]) span {
      background: var(--soft);
      }
  }
  .grid button:disabled {
    color: var(--ink-2);
    opacity: 0.45;
    cursor: default;
  }
  .out {
    color: var(--ink-2);
  }
  .grid [data-kind='period'] span {
    background: var(--pink);
    color: var(--on-pink);
  }
  .grid [data-kind='expected'] span {
    background: var(--expect);
    color: var(--title);
  }
  .grid [data-kind='ovulation'],
  .grid [data-kind='luteal'] {
    color: var(--teal-ink);
  }
  .grid .band {
    position: relative;
    isolation: isolate;
  }
  .grid .band::before {
    content: '';
    position: absolute;
    z-index: -1;
    /* The ends line up with the circles above and below. */
    inset: calc(50% - var(--mark) / 2) max(1px, calc(50% - var(--mark) / 2));
    background: var(--mint);
    border-radius: calc(var(--mark) / 2);
  }
  .grid [data-kind='ovulation']::before {
    background: var(--ovulation);
  }
  .grid .open::before {
    left: 0;
    border-top-left-radius: 0;
    border-bottom-left-radius: 0;
  }
  .grid .more::before {
    right: 0;
    border-top-right-radius: 0;
    border-bottom-right-radius: 0;
  }
  /* A band that goes on in the next week has a square end there. */
  .grid .open.first::before {
    left: max(1px, calc(50% - var(--mark) / 2));
    border-top-left-radius: 6px;
    border-bottom-left-radius: 6px;
  }
  .grid .more.last::before {
    right: max(1px, calc(50% - var(--mark) / 2));
    border-top-right-radius: 6px;
    border-bottom-right-radius: 6px;
  }
  .grid .draft::before {
    background: var(--soft);
  }
  /* The gap down stays close to the gap across. A row is never under 44 px, for the finger. */
  @media (max-width: 379px) {
    .grid {
      --mark: 34px;
      --row: 46px;
    }
  }
  @media (max-width: 339px), (min-width: 640px) and (max-width: 859px) and (max-height: 480px) {
    .grid {
      --mark: 28px;
      --row: 44px;
    }
  }
  @media (min-width: 420px) and (max-width: 469px) {
    .grid {
      --mark: 40px;
      --row: 52px;
    }
  }
  @media (min-width: 470px) and (max-width: 639px), (min-width: 640px) and (min-height: 481px), (min-width: 860px) {
    .grid {
      --mark: 44px;
      --row: 56px;
    }
  }
  /* Later cycles are less sure, so their shapes are lighter. The numbers keep their contrast. */
  .grid [data-kind='expected']:not([data-ahead='0']) span {
    background: color-mix(in srgb, var(--expect) 50%, transparent);
  }
  .grid .band:not([data-ahead='0'])::before {
    opacity: 0.5;
  }
  .grid .today span {
    font-weight: 700;
    outline: 2px solid var(--title);
    outline-offset: 1px;
  }
  .grid .today:focus-visible span {
    outline-width: 4px;
    outline-offset: 3px;
  }
  .grid .selected span {
    background: var(--title);
    color: var(--surface);
    font-weight: 700;
  }
</style>
