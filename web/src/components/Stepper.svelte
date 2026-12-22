<script lang="ts">
  import Icon from './Icon.svelte';

  let {
    label,
    value,
    min,
    max,
    big = false,
    onchange,
  }: { label: string; value: number; min: number; max: number; big?: boolean; onchange: (n: number) => void } = $props();
</script>

<div class={["stepper", { big }]} role="group" aria-label={label}>
  <button class="round" type="button" aria-label="{label}: less" disabled={value <= min} onclick={() => onchange(value - 1)}>
    <Icon name="minus" />
  </button>
  <output aria-live="polite"><b>{value}</b> days</output>
  <button class="round" type="button" aria-label="{label}: more" disabled={value >= max} onclick={() => onchange(value + 1)}>
    <Icon name="plus" />
  </button>
</div>

<style>
  .stepper {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  output {
    min-width: 58px;
    text-align: center;
    color: var(--ink-2);
    white-space: nowrap;
  }
  .stepper b {
    display: inline;
    font-size: inherit;
    font-weight: 700;
    color: var(--title);
  }
  .round:disabled {
    opacity: 0.4;
    cursor: default;
  }
  .big .round {
    width: 52px;
    height: 52px;
  }
  .big output {
    font-size: 1rem;
    font-weight: 600;
  }
  .stepper.big b {
    font-size: 3rem;
    line-height: 1.1;
  }
</style>
