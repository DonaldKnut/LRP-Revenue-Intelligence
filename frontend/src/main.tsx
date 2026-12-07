import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './styles/tailwind.css'
import './styles/global.css'
import './styles/app.css'
import './styles/glass.css'
import './styles/toast.css'
import './styles/theme-refresh.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
