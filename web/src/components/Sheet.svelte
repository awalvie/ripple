<script lang="ts" module>
  // One sheet can open another. The focus then goes back to what opened the first.
  let first: Element | null = null;
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';
  import { prefersReducedMotion } from 'svelte/motion';
  import { settle } from '../lib/focus.ts';
  import Icon from './Icon.svelte';
  import { fade } from 'svelte/transition';

  let {
    title,
    alert = false,
    list = false,
    onclose,
    children,
  }: { title: string; alert?: boolean; list?: boolean; onclose: () => void; children: Snippet } = $props();
  const id = $props.id();
  let leaving = $state(false);

  // showModal gives the focus trap and Esc. Svelte removes the dialog before it can close,
  // so the focus goes back to the opener by hand.
  let opener: Element | null = null;
  const open = (node: HTMLDialogElement) => {
    const from = document.activeElement;
    opener = !from || from === document.body || from.closest('dialog') ? first : from;
    first = opener;
    node.showModal();
    return () => leaving || node.close();
  };
  // A tap outside closes a sheet. An alert needs an answer.
  // The press must begin outside too: a text selection can end there.
  let began = false;
  function outside(e: MouseEvent): boolean {
    if (e.target !== e.currentTarget) return false;
    const box = (e.currentTarget as HTMLElement).getBoundingClientRect();
    return e.clientY < box.top || e.clientY > box.bottom || e.clientX < box.left || e.clientX > box.right;
  }
  // A swipe down on the top of a sheet closes it. A short one springs back.
  let pull = $state(0);
  let pulling = $state(false);
  let from = 0;
  let since = 0;
  function grab(e: PointerEvent) {
    if (alert || !e.isPrimary || e.button !== 0 || (e.target as Element).closest('button')) return;
    pulling = true;
    from = e.clientY;
    since = performance.now();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }
  function release() {
    if (!pulling) return;
    pulling = false;
    const fast = pull > 24 && pull / (performance.now() - since) > 0.5;
    if (pull > 96 || fast) onclose();
    else pull = 0;
  }

  // Stop being modal at once, so the next tap reaches the page. Only the picture fades.
  function leave(e: Event) {
    const node = e.currentTarget as HTMLDialogElement;
    leaving = true;
    node.close();
    // Closing takes the focus out of a sheet that opened in the meantime.
    const top = document.querySelector('dialog:modal');
    if (top) return top.querySelector('h2')?.focus();
    // `show()` would take the focus again.
    node.setAttribute('open', '');
    first = null;
    if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
    else void settle();
  }
</script>

<!-- The keyboard closes it with Esc. -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog
  {@attach open}
  class={{ alert, leaving, pulling }}
  style:transform={pull ? `translateY(${pull}px)` : undefined}
  out:fade={{ duration: prefersReducedMotion.current ? 0 : 140 }}
  onoutrostart={leave}
  role={alert ? 'alertdialog' : undefined}
  aria-labelledby={id}
  data-uicheck-prose={list || undefined}
  onpointerdown={(e) => (began = outside(e))}
  onclick={(e) => began && outside(e) && !alert && !leaving && onclose()}
  oncancel={(e) => {
    e.preventDefault();
    onclose();
  }}
>
  <!-- Esc, the close button and a tap outside do the same. -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div
    class="head"
    onpointerdown={grab}
    onpointermove={(e) => pulling && (pull = Math.max(0, e.clientY - from))}
    onpointerup={release}
    onpointercancel={() => ((pulling = false), (pull = 0))}
  >
    <h2 {id} tabindex="-1">{title}</h2>
    {#if !alert}<button class="round" type="button" aria-label="Close" onclick={onclose}><Icon name="close" /></button>{/if}
  </div>
  {@render children()}
</dialog>

<style>
  dialog {
    width: 100%;
    max-width: 480px;
    max-height: 90dvh;
    margin: auto auto 0;
    border: 0;
    border-radius: var(--r-hero) var(--r-hero) 0 0;
    background: var(--surface);
    color: var(--ink);
    padding: 0 24px calc(20px + env(safe-area-inset-bottom));
    transition: transform 0.25s var(--ease);
    overscroll-behavior: contain;
    font-size: 1rem;
    overflow-y: auto;
    animation: rise 0.28s var(--ease);
  }
  .pulling {
    transition: none;
  }
  .head {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin: 0 -8px 0 0;
    padding-top: 24px;
  }
  dialog:not(.alert) .head {
    touch-action: none;
  }
  /* The grabber: this sheet can be pulled down. */
  dialog:not(.alert) .head::before {
    content: '';
    position: absolute;
    top: 8px;
    left: calc(50% + 4px);
    width: 36px;
    height: 5px;
    margin-left: -18px;
    border-radius: 3px;
    background: var(--step);
  }
  .alert .head {
    margin: 0;
    padding: 0;
  }
  dialog[open] {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  /* The buttons are one group, apart from the text. */
  dialog > :global(:not(.btn) + .btn) {
    margin-top: 16px;
  }
  dialog:has(> :global(.btn.plain:last-child)) {
    padding-bottom: calc(12px + env(safe-area-inset-bottom));
  }
  .alert,
  dialog:global(:not(.alert)) {
    outline: none;
  }
  .alert {
    width: calc(100% - 64px);
    max-width: 380px;
    margin: auto;
    border-radius: var(--r-hero);
    padding: 24px;
    animation-name: settle;
  }
  h2 {
    font-size: 1.375rem;
    line-height: 1.2;
    outline: none;
  }
  dialog::backdrop {
    background: var(--scrim);
    animation: fade 0.2s;
  }
  .leaving {
    position: fixed;
    inset: 0;
    z-index: 1;
    animation: none;
    pointer-events: none;
  }
  @media (min-width: 860px) {
    dialog {
      margin: auto;
      border-radius: var(--r-hero);
      padding-bottom: 24px;
      max-width: 400px;
    }
    dialog:not(.alert) .head::before {
      display: none;
    }
  }
  @keyframes rise {
    from {
      transform: translateY(40px);
      opacity: 0;
    }
  }
  @keyframes settle {
    from {
      transform: scale(0.96);
      opacity: 0;
    }
  }
  @keyframes fade {
    from {
      opacity: 0;
    }
  }
</style>
