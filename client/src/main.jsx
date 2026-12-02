import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.jsx'
import SessionProvider from './session/SessionProvider.jsx'
import RecordsProvider from './records/RecordsProvider.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <SessionProvider>
        <RecordsProvider>
          <App />
        </RecordsProvider>
      </SessionProvider>
    </BrowserRouter>
  </StrictMode>,
)
