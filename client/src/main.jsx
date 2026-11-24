import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource-variable/geist';
import { App } from './app/App';
import './locales/i18n';
import './styles/globals.css';
import { validateClientEnv } from './config/env';

validateClientEnv();

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
