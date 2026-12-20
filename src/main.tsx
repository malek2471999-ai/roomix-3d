import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(new URL('./sw.js', document.baseURI).href, {
      scope: new URL('./', document.baseURI).href,
      updateViaCache: 'none',
    }).catch(() => {
      // Offline support is best-effort; the app remains usable online without it.
    });
  });
}
