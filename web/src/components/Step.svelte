<script lang="ts">
  import type { Snippet } from 'svelte';
  import { goBack } from '../lib/nav.ts';
  import Icon from './Icon.svelte';

  let {
    back,
    step,
    title,
    lead,
    children,
    dock,
  }: { back: string; step: 1 | 2; title: string; lead: string; children: Snippet; dock: Snippet } = $props();
</script>

<div class="screen short">
  <header>
    <a class="round" href={back} aria-label="Back" onclick={(e) => (e.preventDefault(), goBack(back))}><Icon name="back" /></a>
    <p class="dots" role="img" aria-label="Step {step} of 2"><i class={{ on: step === 1 }}></i><i class={{ on: step === 2 }}></i></p>
  </header>
  <main class="scroll">
    <h1>{title}</h1>
    <p class="lead">{lead}</p>
    {@render children()}
  </main>
  <section class="dock" aria-label="Next step">{@render dock()}</section>
</div>

<style>
  .dots {
    flex: 1;
    display: flex;
    justify-content: center;
    gap: 8px;
    padding-right: 56px;
  }
  i {
    width: 8px;
    height: 8px;
    border-radius: 4px;
    background: var(--rest);
  }
  .on {
    width: 24px;
    background: var(--pink);
  }
  h1 {
    font-size: 1.875rem;
    line-height: 1.15;
    padding: 0 4px;
  }
  .lead {
    font-size: 1rem;
    color: var(--ink-2);
    padding: 0 4px;
  }
</style>
