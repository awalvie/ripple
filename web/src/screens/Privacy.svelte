<script lang="ts">
  import Page from '../components/Page.svelte';

  let { back }: { back: string } = $props();
  const PARTS = [
    ['Kept', ['Your periods, your settings and the time you agreed. All in this browser, on this device.', 'Anyone who can unlock this device can open Ripple.']],
    ['Sent', ['Nothing about you. No account, no ads, no tracking.']],
    ['Reminders', ['They go in your calendar app, which may sync them. They say “period” only if you turn on Show details.']],
    ['Shared', ['A summary leaves this device only when you share it.']],
    ['Exports', ['An exported file holds all your data and is not locked. Keep it safe.']],
    ['Deleted', ['“Delete all data” clears Ripple, but not calendar events or exported files.', 'Clearing this site’s data in the browser deletes your periods too.']],
  ] as const;
</script>

<Page title="Privacy" {back} text>
  {#each PARTS as [title, lines] (title)}
    <section>
      <h2>{title}</h2>
      {#each lines as line (line)}<p>{line}</p>{/each}
    </section>
  {/each}
</Page>

<style>
  section {
    padding: 4px 4px 8px;
  }
  h2 {
    font-size: 1.125rem;
    padding-bottom: 4px;
  }
  p {
    font-size: 1rem;
    line-height: 1.5;
  }
  p + p {
    margin-top: 8px;
  }
</style>
