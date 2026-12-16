import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import './styles/themes.css'
import './styles/foundations.css'
import App from './App.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import SessionProvider from './session/SessionProvider.jsx'
import ThemeProvider from './theme/ThemeProvider.jsx'
import RecordsProvider from './records/RecordsProvider.jsx'
import MessagesProvider from './messages/MessagesProvider.jsx'
import AnnouncementsProvider from './announcements/AnnouncementsProvider.jsx'
import ScheduleProvider from './schedule/ScheduleProvider.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <ThemeProvider>
        <BrowserRouter>
          <SessionProvider>
            <RecordsProvider>
              <MessagesProvider>
                <AnnouncementsProvider>
                  <ScheduleProvider>
                    <App />
                  </ScheduleProvider>
                </AnnouncementsProvider>
              </MessagesProvider>
            </RecordsProvider>
          </SessionProvider>
        </BrowserRouter>
      </ThemeProvider>
    </ErrorBoundary>
  </StrictMode>,
)
