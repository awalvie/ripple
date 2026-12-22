<script lang="ts">
  import { app } from '../lib/store.svelte.ts';

  let { next }: { next: string } = $props();
  function agree() {
    app.agree();
    location.hash = next;
  }
</script>

<div class="ground">
  <div class="screen">
    <main data-uicheck-scene="free">
      <div class="mark">
        <svg aria-hidden="true" viewBox="0 0 400 400"><circle cx="200" cy="200" r="96" /><circle cx="200" cy="200" r="144" /><circle cx="200" cy="200" r="198" /></svg>
        <img src="/icon.svg" alt="" width="112" height="112" />
      </div>
      <h1>Your period, on your phone, for free.</h1>
      <p>See when the next one is due. No account, no ads.</p>
    </main>
    <section class="dock" aria-label="Start">
      <button class="btn" type="button" onclick={agree}>Agree and start</button>
      <p>You agree that Ripple keeps your health data on this device.</p>
      {#if app.steps}<button class="link" type="button" onclick={() => app.install()}>Add to Home Screen first</button>{/if}
      <a href="#/privacy">Privacy policy</a>
      <p>Estimates only. Not a contraceptive.</p>
    </section>
  </div>
</div>

<style>
  .ground {
    background: var(--baby);
    overflow: hidden;
  }
  .screen {
    min-height: 100dvh;
    height: auto;
  }
  main {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 24px;
    padding: 32px 32px 16px;
    text-align: center;
  }
  /* Ripples from the mark, as from the wheel when a period is saved. */
  .mark {
    position: relative;
    display: grid;
    place-items: center;
    margin-bottom: 16px;
  }
  .mark svg {
    position: absolute;
    width: 336px;
    height: 336px;
    fill: none;
    stroke: var(--step);
    stroke-width: 2;
    /* The rings fade before they reach the title. */
    mask-image: linear-gradient(black 45%, transparent 66%);
  }
  .mark circle:nth-child(2) {
    opacity: 0.6;
  }
  .mark circle:nth-child(3) {
    opacity: 0.3;
  }
  .mark img,
  h1,
  main p {
    position: relative;
  }
  h1 {
    font-size: 2.125rem;
    line-height: 1.15;
  }
  main p {
    max-width: 24ch;
    font-size: 1.0625rem;
  }
  .dock {
    text-align: center;
    font-size: 0.8125rem;
  }
  .link {
    width: 100%;
    color: var(--title);
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  a,
  .link {
    min-height: 44px;
    display: grid;
    place-items: center;
    font-size: 0.9375rem;
    font-weight: 700;
  }
  @media (min-width: 860px) {
    main {
      flex: none;
      padding-bottom: 32px;
    }
  }
</style>
