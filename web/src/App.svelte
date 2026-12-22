<script lang="ts">
  import Dialogs from './components/Dialogs.svelte';
  import { MediaQuery } from 'svelte/reactivity';
  import { track } from './lib/nav.ts';
  import { app } from './lib/store.svelte.ts';
  import History from './screens/History.svelte';
  import Home from './screens/Home.svelte';
  import LastPeriod from './screens/LastPeriod.svelte';
  import Lengths from './screens/Lengths.svelte';
  import Privacy from './screens/Privacy.svelte';
  import Settings from './screens/Settings.svelte';
  import Welcome from './screens/Welcome.svelte';

  const read = () => location.hash.replace(/^#\/?/, '');
  let route = $state(read());

  // Before setup is done, only the setup screens open. After it, they do not.
  const screen = $derived.by(() => {
    if (route === 'privacy') return 'privacy';
    if (app.data.onboarded) {
      // History opens from Home and from Settings, and goes back there.
      if (route === 'settings/history') return 'history';
      return route === 'settings' || route === 'history' ? route : 'home';
    }
    if (!app.data.consentAt) return 'welcome';
    return route === 'welcome' || route === 'last' ? route : 'lengths';
  });

  const TITLES = {
    welcome: 'Welcome',
    lengths: 'Usual lengths',
    last: 'Last period',
    privacy: 'Privacy',
    settings: 'Settings',
    history: 'History',
    home: '',
  };

  // `public/theme.js` does the same before the first paint.
  $effect(() => {
    document.documentElement.dataset.theme = app.settings.theme;
  });

  // The status bar takes the colour of the screen under it.
  const dark = new MediaQuery('prefers-color-scheme: dark');
  $effect(() => {
    void [dark.current, app.settings.theme, screen];
    const { backgroundColor } = getComputedStyle(document.querySelector('.ground') ?? document.body);
    for (const m of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) m.content = backgroundColor;
  });

  // Screen readers and keyboards start at the title of the new screen.
  let shown = '';
  $effect(() => {
    const first = shown === '';
    shown = screen;
    document.title = TITLES[screen] ? `${TITLES[screen]} · Ripple` : 'Ripple';
    if (first || document.querySelector('dialog[open]')) return;
    const title = document.querySelector('h1');
    title?.setAttribute('tabindex', '-1');
    title?.focus({ preventScroll: true });
  });
</script>

<svelte:window
  onhashchange={(e) => {
    track(new URL(e.oldURL).hash);
    route = read();
    // These open as the screen changes, so they stay.
    if (!['remind', 'message', 'unreadable'].includes(app.dialog?.kind ?? '')) app.dialog = null;
  }}
/>

{#if screen === 'welcome'}<Welcome next="#/lengths" />
{:else if screen === 'lengths'}<Lengths back="#/welcome" next="#/last" />
{:else if screen === 'last'}<LastPeriod back="#/lengths" />
{:else if screen === 'privacy'}<Privacy back={app.data.onboarded ? '#/settings' : '#/welcome'} />
{:else if screen === 'settings'}<Settings />
{:else if screen === 'history'}<History back={route === 'settings/history' ? '#/settings' : '#/'} />
{:else}<Home />{/if}

<Dialogs />
