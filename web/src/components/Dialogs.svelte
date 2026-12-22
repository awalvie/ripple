<script lang="ts">
  import { days, fromISO, range, short } from '../lib/day.ts';
  import { join, lastDay } from '../lib/periods.ts';
  import { app } from '../lib/store.svelte.ts';
  import CycleSheet from './CycleSheet.svelte';
  import Sheet from './Sheet.svelte';

  const close = () => (app.dialog = null);
  const d = $derived(app.dialog);
  // The message at the bottom is behind the alert, so the button answers.
  let saved = $state(false);
  $effect(() => {
    if (d?.kind !== 'clear') saved = false;
  });
  const copied = $derived(fromISO(app.settings.copied));
</script>

{#if d?.kind === 'cycle' && 'next' in app.outlook}
  <CycleSheet out={app.outlook} onclose={close} />
{:else if d?.kind === 'share'}
  <Sheet title="Share a summary" onclose={close}>
    <p class="summary" data-uicheck-user>{d.text}</p>
    <button class="btn" type="button" onclick={() => app.share(d.text)}>{typeof navigator.share === 'function' ? 'Share' : 'Copy'}</button>
  </Sheet>
{:else if d?.kind === 'install'}
  <Sheet title="Add Ripple to your Home Screen" list onclose={close}>
    <ol>
      <li>Tap Share in Safari, or the three dots first.</li>
      <li>Tap Add to Home Screen, then Add.</li>
      <li>Open Ripple from the new icon.</li>
    </ol>
    {#if app.periods.length}
      <p>The new app starts empty. Export here, restore there.</p>
      <button class="btn" type="button" onclick={() => app.exportData()}>Export my data</button>
    {:else}
      <p>Do this before you log.</p>
    {/if}
  </Sheet>
{:else if d?.kind === 'remind'}
  <Sheet title="Remind me when it is due?" onclose={() => app.refuseReminders()}>
    <p>
      {app.offer.length > 1 ? 'The day before, and if it is late.' : 'Only if it is late.'}
    </p>
    <button class="btn" type="button" onclick={() => app.allowReminders()}>Add to calendar</button>
    <button class="btn plain" type="button" onclick={() => app.refuseReminders()}>Not now</button>
  </Sheet>
{:else if d?.kind === 'remove'}
  <Sheet alert title="Remove this period?" onclose={close}>
    {const last = $derived(lastDay(d.period, app.today))}
    <p>
      {range(d.period.start, last)} ({days(last - d.period.start + 1)})
    </p>
    <div class="pair">
      <button class="btn soft" type="button" onclick={close}>Cancel</button>
      <button class="btn soft" type="button" onclick={() => app.remove(d.period)}>Remove</button>
    </div>
  </Sheet>
{:else if d?.kind === 'same'}
  <Sheet alert title="Is this the same period?" onclose={close}>
    {const both = $derived(join(d.near, d.add, app.today))}
    <p>You logged {range(d.near.start, d.near.end)}. Together: {range(both.start, Math.min(both.end, Math.max(both.start, app.today)))}.</p>
    <button class="btn" type="button" onclick={() => app.answerSame(true)}>One period</button>
    <button class="btn soft" type="button" onclick={() => app.answerSame(false)}>Two periods</button>
    <button class="btn plain" type="button" onclick={close}>Cancel</button>
  </Sheet>
{:else if d?.kind === 'clear'}
  <Sheet alert title="Delete all data?" onclose={close}>
    <p>
      This cannot be undone.
      {#if app.periods.length}{copied === null ? 'You have no copy.' : `Last copy: ${short(copied)}.`}{/if}
    </p>
    {#if app.periods.length}<button class="btn" type="button" onclick={() => (app.exportData(), (saved = true))}><span aria-live="polite">{saved ? 'Copy saved' : 'Export my data first'}</span></button>{/if}
    <button class="btn soft" type="button" onclick={() => app.clear()}>Delete all data</button>
    <button class="btn plain" type="button" onclick={close}>Cancel</button>
  </Sheet>
{:else if d?.kind === 'restore'}
  <Sheet alert title="Restore this file?" onclose={close}>
    <p>{d.data.periods.length} {d.data.periods.length === 1 ? 'period' : 'periods'}. This replaces what is here now.</p>
    <div class="pair">
      <button class="btn soft" type="button" onclick={close}>Cancel</button>
      <button class="btn soft" type="button" onclick={() => app.restore(d.data)}>Restore</button>
    </div>
  </Sheet>
{:else if d?.kind === 'unreadable'}
  <Sheet alert title="Your data cannot be read" onclose={close}>
    <p>Save a copy before you start again.</p>
    <button class="btn" type="button" onclick={() => app.saveUnreadable(d.text)}>Save a copy</button>
    <button class="btn soft" type="button" onclick={close}>Close</button>
  </Sheet>
{:else if d?.kind === 'message'}
  <Sheet alert title={d.title} onclose={close}>
    <p>{d.body}</p>
    <button class="btn" type="button" onclick={close}>OK</button>
  </Sheet>
{/if}

<style>
  /* Two short answers sit side by side, Cancel first. Neither stands out, so people read before they tap. */
  .pair {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(6rem, 1fr));
    gap: 8px;
    margin-top: 16px;
  }
  .pair .btn {
    min-height: 48px;
    padding-inline: 8px;
  }
  .summary {
    padding: 16px 16px;
    border-radius: var(--r-in);
    background: var(--baby-2);
    font-size: 0.9375rem;
    white-space: pre-line;
  }
  ol {
    margin: 0;
    padding-left: 24px;
    font-weight: 600;
    line-height: 1.7;
  }
</style>
