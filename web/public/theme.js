// Runs before the first paint, so a chosen theme does not flash. App.svelte keeps it up to date.
try {
  document.documentElement.dataset.theme = JSON.parse(localStorage.getItem('ripple')).settings.theme;
} catch {
  // No saved data yet: the device decides.
}
