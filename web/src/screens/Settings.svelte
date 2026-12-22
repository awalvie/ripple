<script lang="ts">
  import Icon from '../components/Icon.svelte';
  import Page from '../components/Page.svelte';
  import Stepper from '../components/Stepper.svelte';
  import Switch from '../components/Switch.svelte';
  import { fromISO, short } from '../lib/day.ts';
  import { LIMITS, THEMES } from '../lib/data.ts';
  import { isOld, nextText } from '../lib/reminders.ts';
  import { app } from '../lib/store.svelte.ts';

  const LOOKS = { auto: 'Auto', light: 'Light', dark: 'Dark' };
  const s = $derived(app.settings);
  const st = $derived(app.stats);
  // A date shows only when the calendar has it, or the switch would promise too much.
  const next = (id: string) => {
    const r = app.reminders.find((x) => x.id === id);
    if (!r || !isOld([r], s.calendar)) return nextText(r?.day);
    return s.calendar ? '' : ' Not in your calendar.';
  };
  const calendarText = $derived.by(() => {
    if (!app.reminders.length) return 'No dates to add yet';
    if (!s.calendar) return 'Not in your calendar yet';
    return app.calendarOld ? 'Reminders changed' : 'Open the file to finish';
  });
  const learnText = $derived(
    !s.learn
      ? 'Off'
      : st.estimate
        ? 'Starts after two cycles'
        : `Period ${st.periodLen} days · cycle ${st.cycleLen} days`,
  );
  const copied = $derived(fromISO(s.copied));
  let file: HTMLInputElement;
  function chosen() {
    const f = file.files?.[0];
    if (f) void app.readFile(f);
    file.value = '';
  }
</script>

<Page title="Settings" back="#/">
  <section aria-labelledby="s-remind">
    <h2 id="s-remind">Reminders</h2>
    <div class="card rows">
      <Switch label="Period tomorrow" detail="The day before.{next('tomorrow')}" on={s.remindTomorrow} onchange={(on) => app.set('remindTomorrow', on)} />
      <Switch label="Period is late" detail="After 3 days.{next('late')}" on={s.remindLate} onchange={(on) => app.set('remindLate', on)} />
      <Switch
        label="Show details"
        detail={s.remindDetails ? 'Says “period”' : 'Does not say “period”'}
        on={s.remindDetails}
        onchange={(on) => app.set('remindDetails', on)}
      />
      {#if s.remindTomorrow || s.remindLate}
        <div class="row add">
          <small>{calendarText}</small>
          {#if app.reminders.length}
            <button class={['btn small', { soft: !app.calendarOld }]} type="button" onclick={() => app.addToCalendar(true)}>
              {!s.calendar ? 'Add to calendar' : app.calendarOld ? 'Update' : 'Add again'}
            </button>
          {/if}
        </div>
      {/if}
    </div>
    {#if app.calendarExtra.length}<p class="quiet note">Delete the old reminder in your calendar.</p>{/if}
  </section>

  <section aria-labelledby="s-cycle">
    <h2 id="s-cycle">Your cycle</h2>
    <div class="card rows">
      <Switch label="Learn from my history" detail={learnText} on={s.learn} onchange={(on) => app.set('learn', on)} />
      {#if st.estimate}
        {#each [['periodLen', 'Period length'], ['cycleLen', 'Cycle length']] as const as [key, label] (key)}
          {const [min, max] = $derived(LIMITS[key])}
          <div class="row">
            <span class="text"><b>{label}</b></span>
            <Stepper {label} value={s[key]} {min} {max} onchange={(n) => app.setLength(key, n)} />
          </div>
        {/each}
      {/if}
      <a class="row" href="#/settings/history">
        <span class="text"><b>History</b><small>All logged periods</small></span>
        <Icon name="next" size={18} />
      </a>
    </div>
  </section>

  <section aria-labelledby="s-theme">
    <h2 id="s-theme">Theme</h2>
    <div class="card themes" role="radiogroup" aria-labelledby="s-theme">
      {#each THEMES as t (t)}
        <label><input type="radio" name="theme" value={t} checked={s.theme === t} onchange={() => app.set('theme', t)} />{LOOKS[t]}</label>
      {/each}
    </div>
  </section>

  <section aria-labelledby="s-data">
    <h2 id="s-data">Your data</h2>
    <div class="card rows">
      {#if app.canInstall}
        <button class="row" type="button" onclick={() => app.install()}>
          <span class="text"><b>Add to Home Screen</b><small>Keeps your data safer</small></span>
          <Icon name="next" size={18} />
        </button>
      {/if}
      <button class="row" type="button" onclick={() => app.exportData()}>
        <span class="text"><b>Export my data</b><small>{copied === null ? 'No copy saved yet' : `Last copy: ${short(copied)}`}</small></span>
        <Icon name="save" size={18} />
      </button>
      <button class="row" type="button" onclick={() => file.click()}>
        <span class="text"><b>Restore from a file</b><small>From an export</small></span>
        <Icon name="open" size={18} />
      </button>
      <a class="row" href="#/privacy">
        <span class="text"><b>Privacy</b><small>What stays here</small></span>
        <Icon name="next" size={18} />
      </a>
    </div>
    <input bind:this={file} type="file" accept=".json,application/json" hidden onchange={chosen} aria-label="Ripple file" />
  </section>

  <button class="btn clear" type="button" onclick={() => (app.dialog = { kind: 'clear' })}>Delete all data</button>
  <p class="quiet">Estimates only. Not a contraceptive.</p>
</Page>

<style>
  h2 {
    font-size: 0.9375rem;
    padding: 4px 20px 8px;
  }
  .themes {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    padding: 4px;
    border-radius: 26px;
    background: var(--soft);
    box-shadow: none;
  }
  .themes label {
    position: relative;
    min-height: 44px;
    display: grid;
    place-items: center;
    border-radius: 22px;
    font-size: 1rem;
    font-weight: 600;
    color: var(--title);
    cursor: pointer;
  }
  .themes input {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    margin: 0;
    opacity: 0;
    cursor: pointer;
  }
  .themes label:has(:checked) {
    background: var(--thumb);
    box-shadow: 0 1px 4px var(--shade);
  }
  .themes label:has(:focus-visible) {
    outline: 3px solid var(--title);
    outline-offset: 2px;
  }
  .add {
    flex-wrap: wrap;
  }
  .add small {
    flex: 1 1 120px;
  }
  .clear {
    min-height: 48px;
    font-size: 0.9375rem;
    background: var(--surface);
    color: var(--title);
    box-shadow: var(--shadow);
  }
  .clear:active {
    background: var(--soft);
  }
  @media (hover: hover) {
    .clear:hover {
      background: var(--soft);
      }
  }
  .note {
    padding-top: 8px !important;
  }
  .quiet {
    padding: 0 20px;
  }
</style>
