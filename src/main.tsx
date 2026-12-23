import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import { StoreProvider } from './store.tsx';
import { App } from './App.tsx';
import './styles.css';

// Service Worker: App läuft offline; neue Versionen werden automatisch geladen.
// Die Daten liegen in IndexedDB und bleiben bei Updates erhalten.
registerSW({ immediate: true });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <StoreProvider>
      <App />
    </StoreProvider>
  </StrictMode>,
);
