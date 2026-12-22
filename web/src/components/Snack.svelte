<script lang="ts">
  import { settle } from '../lib/focus.ts';
  import { app } from '../lib/store.svelte.ts';

  // The message waits while the pointer is on it or the focus is in it.
  let over = $state(false);
  let inside = $state(false);
  $effect(() => {
    app.held = over || inside;
    return () => (app.held = false);
  });
  // An element that is removed sends no leave event.
  const gone = () => () => {
    over = false;
    inside = false;
  };
</script>

<div role="status" class={{ idle: !app.snack }}>
  {#if app.snack}
    {#key app.snack.id}
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <div
        class="snack"
        {@attach gone}
        onpointerenter={() => (over = true)}
        onpointerleave={() => (over = false)}
        onfocusin={() => (inside = true)}
        onfocusout={() => (inside = false)}
      >
        <span>{app.snack.text}</span>
        {#if app.snack.undo}<button type="button" onclick={() => (app.undo(), void settle())}>Undo</button>{/if}
      </div>
    {/key}
  {/if}
</div>

<style>
  /* An empty message takes no gap. */
  .idle {
    position: absolute;
  }
  .snack {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: 52px;
    padding: 4px 4px 4px 16px;
    border-radius: 16px;
    background: var(--snack);
    color: var(--snack-ink);
    font-weight: 600;
    animation: up 0.25s var(--ease);
  }
  button {
    min-height: 44px;
    min-width: 64px;
    border-radius: 12px;
    color: var(--snack-act);
    font-weight: 700;
  }
  button:focus-visible {
    outline-color: var(--snack-act);
    outline-offset: -3px;
  }
  @keyframes up {
    from {
      transform: translateY(12px);
      opacity: 0;
    }
  }
</style>
