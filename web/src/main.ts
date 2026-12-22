import './app.css';
import { mount } from 'svelte';
import App from './App.svelte';

const target = document.getElementById('app')!;
target.replaceChildren();
mount(App, { target });

// Safari on iPhone shows `:active` styles only if the page listens for touches.
document.addEventListener('touchstart', () => {}, { passive: true });

// Service workers need https or localhost. Without one the app still works, but only online.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => {});
}
