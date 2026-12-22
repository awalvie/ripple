<script lang="ts">
  import Step from '../components/Step.svelte';
  import Stepper from '../components/Stepper.svelte';
  import { LIMITS } from '../lib/data.ts';
  import { app } from '../lib/store.svelte.ts';

  let { back, next }: { back: string; next: string } = $props();
  // The fields the user does not know.
  let unsure = $state<string[]>([]);
  const FIELDS = [
    { key: 'periodLen', label: 'Period length', usual: 5 },
    { key: 'cycleLen', label: 'Cycle length', usual: 28 },
  ] as const;
</script>

<Step
  {back}
  step={1}
  title="How long are your periods and cycles?"
  lead="A guess is fine."
>
  {#each FIELDS as f (f.key)}
    {const [min, max] = $derived(LIMITS[f.key])}
    <section class="card">
      <h2>{f.label}</h2>
      <Stepper big label={f.label} value={app.settings[f.key]} {min} {max} onchange={(n) => (app.setLength(f.key, n), (unsure = unsure.filter((k) => k !== f.key)))} />
      <div class="foot">
        <span class="quiet" role="status">{unsure.includes(f.key) ? `We start with ${f.usual}` : `${min} to ${max}`}</span>
        <button type="button" aria-label="I don’t know my {f.label.toLowerCase()}" onclick={() => (app.setLength(f.key, f.usual), unsure.push(f.key))}>I don’t know</button>
      </div>
    </section>
  {/each}
  {#snippet dock()}<a class="btn go" href={next}>Continue</a>{/snippet}
</Step>

<style>
  section {
    padding: 16px 20px 8px;
  }
  h2 {
    font-size: 0.9375rem;
    padding-bottom: 8px;
  }
  .foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-top: 8px;
  }
  .foot button {
    min-height: 44px;
    font-weight: 700;
    color: var(--title);
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  .go {
    display: grid;
    place-items: center;
    text-decoration: none;
  }
</style>
