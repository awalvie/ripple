<script lang="ts">
  let { label, detail, on, onchange }: { label: string; detail: string; on: boolean; onchange: (on: boolean) => void } = $props();
</script>

<button class="row" type="button" role="switch" aria-checked={on} onclick={() => onchange(!on)}>
  <span class="text"><b>{label}</b><small>{detail}</small></span>
  <span class="track" aria-hidden="true"></span>
</button>

<style>
  .track {
    flex: none;
    width: 52px;
    height: 30px;
    border-radius: 15px;
    padding: 2px;
    background: var(--track);
    transition: background-color 0.18s;
  }
  .track::before {
    content: '';
    display: block;
    width: 26px;
    height: 26px;
    border-radius: 50%;
    background: var(--knob);
    box-shadow: 0 1px 4px var(--shade);
    transition: transform 0.18s var(--ease);
  }
  [aria-checked='true'] .track {
    background: var(--pink);
  }
  [aria-checked='true'] .track::before {
    transform: translateX(22px);
  }
</style>
