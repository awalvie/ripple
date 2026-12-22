// Each screen in the browser history remembers the screen before it. So "Back" really goes back,
// and a swipe from the edge of an iPhone does the same as the button.
const clean = (hash: string) => hash.replace(/^#\/?/, '');
let swapped = false;

// Call on every hash change.
export function track(from: string) {
  if (history.state) return;
  history.replaceState({ from: swapped ? null : clean(from) }, '');
  swapped = false;
}

export function goBack(to: string) {
  if (history.state?.from === clean(to)) return history.back();
  // Opened from a link or a reload: there is nothing to go back to.
  swapped = true;
  location.replace(to || '#/');
}
