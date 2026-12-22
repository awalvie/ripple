import { tick } from 'svelte';

// The control that had the focus is gone. Go to the main button, or to the title of the screen.
export async function settle() {
  await tick();
  if (document.querySelector('dialog:modal')) return;
  const button = document.querySelector<HTMLElement>('.home .dock > .btn, .home .dock .btn.grow, .home .dock .btn');
  const title = document.querySelector<HTMLElement>('h1');
  if (!button) title?.setAttribute('tabindex', '-1');
  (button ?? title)?.focus({ preventScroll: true });
}
