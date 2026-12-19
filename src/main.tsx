import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Register offline-first service worker using relative scope
try {
  registerSW({ immediate: true });
} catch {
  // Ignore SW registration errors in restricted frames
}

createRoot(document.getElementById('root')!).render(<App />);
