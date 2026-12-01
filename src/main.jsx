import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// a link ending in ?lang=id or ?lang=en opens in that language
const linked = new URLSearchParams(window.location.search).get('lang')
if (linked === 'id' || linked === 'en') {
  try {
    localStorage.setItem('lang', linked)
  } catch {
    // storage unavailable: the page opens in English
  }
}

const root = document.getElementById('root')
const app = (
  <StrictMode>
    <App />
  </StrictMode>
)

// the built page is prerendered (scripts/prerender.mjs); the dev server starts empty
if (root.firstElementChild) hydrateRoot(root, app)
else createRoot(root).render(app)
