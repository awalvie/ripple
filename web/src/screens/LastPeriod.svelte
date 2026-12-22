<script lang="ts">
  import Calendar from '../components/Calendar.svelte';
  import Step from '../components/Step.svelte';
  import { parts, type Day } from '../lib/day.ts';
  import { app } from '../lib/store.svelte.ts';

  let { back }: { back: string } = $props();
  let day = $state<Day | null>(null);
  let view = $state({ y: parts(app.today).y, m: parts(app.today).m });
  const marks = $derived(new Map(day === null ? [] : [[day, { kind: 'period' as const, ahead: 0 }]]));

  function done(start: Day | null) {
    app.finish(start);
    location.hash = '';
  }
</script>

<Step {back} step={2} title="When did your last period start?" lead="Tap the first day.">
  <section class="card" aria-label="Calendar">
    <Calendar today={app.today} {marks} min={app.today - 365} max={app.today} pan bind:view ontap={(d) => (day = d)} />
  </section>
  {#snippet dock()}
    <button class="btn" type="button" disabled={day === null} onclick={() => done(day)}>Done</button>
    <button class="btn plain" type="button" onclick={() => done(null)}>Skip for now</button>
  {/snippet}
</Step>

<style>
  section {
    padding: 12px 12px 16px;
  }
</style>
