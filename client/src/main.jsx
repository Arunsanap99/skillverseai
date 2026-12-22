import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource-variable/geist';
import { App } from './app/App';
import './locales/i18n';
import './styles/globals.css';
import { validateClientEnv } from './config/env';

// An open tab can reference chunks removed by a newer Hosting release.
window.addEventListener('vite:preloadError', (event) => {
  if (!/failed to fetch dynamically imported module|importing a module script failed|error loading dynamically imported module|unable to preload css/i.test(event.payload?.message)) return;
  const key = 'skillverse:chunk-reload';
  try {
    if (Date.now() - Number(sessionStorage.getItem(key)) < 60000) return;
    sessionStorage.setItem(key, String(Date.now()));
  } catch {
    return;
  }
  event.preventDefault();
  window.location.reload();
});

validateClientEnv();

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
