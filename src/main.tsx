import { StrictMode } from 'react'
import ReactDOM from 'react-dom/client'
import { unstable_HistoryRouter as HistoryRouter } from 'react-router-dom'
import App from './App'
import ErrorBoundary from './components/ErrorBoundary'
import { applyTheme, getInitialTheme } from './hooks/useTheme'
import { createTransitionHistory } from './motion/viewTransition'
// Variable fonts: every weight (400/500/600) from one file per subset, upright only.
import '@fontsource-variable/geist/wght.css'
import '@fontsource-variable/geist-mono/wght.css'
import './index.css'
import './motion/motion.css'

// Apply the stored theme before the first render to avoid a dark→light flash.
applyTheme(getInitialTheme())

const rootElement = document.getElementById('root')
if (!rootElement) throw new Error('Root element #root not found in index.html')

// Navigations commit synchronously (no React transition) so they can run
// inside document.startViewTransition — see motion/viewTransition.ts.
const history = createTransitionHistory()

ReactDOM.createRoot(rootElement).render(
  <StrictMode>
    <ErrorBoundary>
      <HistoryRouter history={history} unstable_useTransitions={false}>
        <App />
      </HistoryRouter>
    </ErrorBoundary>
  </StrictMode>
)
