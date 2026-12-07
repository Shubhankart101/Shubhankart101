import { StrictMode, lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import './base.css'
import App from './Portfolio.jsx'
import RecoveryPage, { PortfolioErrorBoundary } from './RecoveryPage.jsx'
import { persistScenePrefs, restoreScenePrefs } from './explore/scenePrefs.js'

const QuickView = lazy(() => import('./QuickView.jsx'))
const quickMode = new URLSearchParams(window.location.search).get('mode') === 'quick'

restoreScenePrefs()
persistScenePrefs()

const appPath = import.meta.env.BASE_URL.replace(/\/+$/, '')
const currentPath = window.location.pathname.replace(/\/+$/, '') || '/'
const isPortfolioPath = currentPath === '/' || currentPath === '/index.html' || currentPath === appPath || currentPath === `${appPath}/index.html`

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <PortfolioErrorBoundary>
      {isPortfolioPath && quickMode
        ? <Suspense fallback={null}><QuickView /></Suspense>
        : isPortfolioPath ? <App /> : <RecoveryPage code="404" />}
    </PortfolioErrorBoundary>
  </StrictMode>,
)
