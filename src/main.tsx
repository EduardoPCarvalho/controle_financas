import { createRoot } from 'react-dom/client'
import Gate from './Gate'
import ErrorBoundary from './components/ErrorBoundary'
import './styles.css'
createRoot(document.getElementById('root')!).render(<ErrorBoundary><Gate /></ErrorBoundary>)
