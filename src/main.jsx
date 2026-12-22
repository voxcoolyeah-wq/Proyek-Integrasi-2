import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/theme.css'
import './index.css'
import App from './App.jsx'
import DataGate from './components/DataGate'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <DataGate>
      <App />
    </DataGate>
  </StrictMode>,
)
