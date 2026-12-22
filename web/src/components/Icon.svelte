<script lang="ts">
  const PATHS = {
    back: 'M15 18l-6-6 6-6',
    next: 'M9 6l6 6-6 6',
    minus: 'M6 12h12',
    plus: 'M6 12h12M12 6v12',
    close: 'M7 7l10 10M17 7L7 17',
    history: 'M4.6 8.5A8.5 8.5 0 1 1 3.5 12M4 4v4.6h4.6M12 7.5V12l3 2',
    save: 'M12 4v11M7 10.5l5 5 5-5M5 20h14',
    open: 'M12 16V5M7 9.5l5-5 5 5M5 20h14',
    gear: 'M9.75 4.74 L10.31 2.14 L13.69 2.14 L14.25 4.74 L15.55 5.28 L17.77 3.83 L20.17 6.23 L18.72 8.45 L19.26 9.75 L21.86 10.31 L21.86 13.69 L19.26 14.25 L18.72 15.55 L20.17 17.77 L17.77 20.17 L15.55 18.72 L14.25 19.26 L13.69 21.86 L10.31 21.86 L9.75 19.26 L8.45 18.72 L6.23 20.17 L3.83 17.77 L5.28 15.55 L4.74 14.25 L2.14 13.69 L2.14 10.31 L4.74 9.75 L5.28 8.45 L3.83 6.23 L6.23 3.83 L8.45 5.28 Z',
  };
  let { name, size = 20 }: { name: keyof typeof PATHS; size?: number } = $props();
</script>

<svg
  aria-hidden="true"
  width={size}
  height={size}
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width={name === 'gear' || name === 'history' ? 2 : 2.5}
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d={PATHS[name]} />
  {#if name === 'gear'}<circle cx="12" cy="12" r="3.2" />{/if}
</svg>
