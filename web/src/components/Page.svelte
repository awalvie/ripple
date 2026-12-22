<script lang="ts">
  import type { Snippet } from 'svelte';
  import { goBack } from '../lib/nav.ts';
  import Icon from './Icon.svelte';
  import Snack from './Snack.svelte';

  let { title, back, empty = false, text = false, action, children }: { title: string; back: string; empty?: boolean; text?: boolean; action?: Snippet; children: Snippet } = $props();
</script>

<div class="screen">
  <header>
    <a class="round" href={back} aria-label="Back" onclick={(e) => (e.preventDefault(), goBack(back))}><Icon name="back" /></a>
    <h1>{title}</h1>
    {#if action}<div class="action">{@render action()}</div>{/if}
  </header>
  <!-- A page of text has nothing to focus, so the page itself takes the keys that scroll. -->
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <main tabindex={text ? 0 : undefined} class="scroll" data-uicheck-scene={empty ? 'free' : undefined}>{@render children()}</main>
  <div class="snacks"><Snack /></div>
</div>

<style>
  main:focus-visible {
    outline-offset: -4px;
    border-radius: var(--r-card);
  }
  header {
    display: grid !important;
    grid-template-columns: 1fr auto 1fr;
  }
  h1 {
    font-size: 1.125rem !important;
    text-align: center;
  }
  .action {
    justify-self: end;
  }
  .snacks :global(.snack) {
    margin: 0 var(--edge) calc(20px + env(safe-area-inset-bottom));
  }
</style>
