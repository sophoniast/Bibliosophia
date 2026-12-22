import { Component, Suspense, lazy, useState } from 'react'
import { BookOpenText, Compass, Home, Library, Menu, PenLine, Share2, X } from 'lucide-react'
import { BrowserRouter, NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { ThemeProvider } from './context/ThemeContext'
import { AuthProvider } from './context/AuthContext'
import ThemeDock from './components/ThemeDock'

const HomePage = lazy(() => import('./pages/HomePage'))
const MapReaderPage = lazy(() => import('./pages/MapReaderPage'))
const BibleReaderPage = lazy(() => import('./pages/BibleReaderPage'))
const ScribePage = lazy(() => import('./pages/ScribePage'))
const LibraryPage = lazy(() => import('./pages/LibraryPage'))
const ConnectionsPage = lazy(() => import('./pages/ConnectionsPage'))

const appNavItems = [
  { to: '/', label: 'Hub', icon: Home, end: true },
  { to: '/reader', label: 'Read', icon: BookOpenText },
  { to: '/map', label: 'Atlas', icon: Compass },
  { to: '/scribe', label: 'Scribe', icon: PenLine },
  { to: '/library', label: 'Library', icon: Library },
]

const studyNavItems = [
  ...appNavItems,
  { to: '/connections', label: 'Web', icon: Share2 },
]

function AppMenu() {
  const location = useLocation()
  const [isOpen, setIsOpen] = useState(false)
  if (location.pathname !== '/') return null

  const activeItem = appNavItems.find((item) => (
    item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)
  )) || appNavItems[0]

  return (
    <div className={`app-menu ${isOpen ? 'open' : ''}`}>
      <button
        aria-expanded={isOpen}
        aria-label={isOpen ? 'Close app menu' : 'Open app menu'}
        className="app-menu-trigger"
        onClick={() => setIsOpen((value) => !value)}
        type="button"
      >
        {isOpen ? <X size={18} /> : <Menu size={18} />}
        <span>{activeItem.label}</span>
      </button>
      <nav aria-label="App sections" className="app-menu-panel">
        {appNavItems.map((item) => (
          <NavLink
            className={({ isActive }) => `app-menu-link${isActive ? ' active' : ''}`}
            end={item.end}
            key={item.to}
            onClick={() => setIsOpen(false)}
            to={item.to}
          >
            <item.icon size={18} />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}

function StudyNav() {
  const location = useLocation()

  return (
    <header className="study-nav">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <NavLink className="study-nav-mark" end to="/">Bibliosophia</NavLink>
      <nav aria-label="Study sections" className="study-nav-links">
        {studyNavItems.map((item) => {
          const active = item.end
            ? location.pathname === item.to
            : location.pathname.startsWith(item.to)
          return (
            <NavLink
              aria-current={active ? 'page' : undefined}
              aria-label={item.to === '/connections' ? 'Cross-references' : undefined}
              className={`${active ? 'active' : ''}${item.to === '/connections' ? ' xref-nav-link' : ''}`.trim()}
              end={item.end}
              key={item.to}
              to={item.to}
            >
              <item.icon aria-hidden="true" size={16} />
              <span>{item.label}</span>
            </NavLink>
          )
        })}
      </nav>
      <ThemeDock />
    </header>
  )
}

function AmbientBackdrop() {
  return (
    <>
      <div className="ambient-backdrop" aria-hidden="true">
        <div className="ambient-blob ambient-blob-one" />
        <div className="ambient-blob ambient-blob-two" />
        <div className="ambient-blob ambient-blob-three" />
      </div>
      <div className="ambient-art" aria-hidden="true" />
      <div className="ambient-vignette" aria-hidden="true" />
      <div className="ambient-grain" aria-hidden="true" />
    </>
  )
}

class AppErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error) {
    console.error('Bibliosophia route error', error)
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="route-error">
          <div className="glass-panel route-error-panel">
            <p className="section-kicker">Recovery Mode</p>
            <h1>Bibliosophia caught a page error.</h1>
            <p>Use the menu to reopen a section, or refresh the page to restore the current view.</p>
            <button type="button" onClick={() => this.setState({ hasError: false })}>
              Try Again
            </button>
          </div>
        </main>
      )
    }

    return this.props.children
  }
}

function RouteErrorBoundary({ children }) {
  const location = useLocation()
  return <AppErrorBoundary key={location.pathname}>{children}</AppErrorBoundary>
}

function App() {
  return (
    <AuthProvider>
      <ThemeProvider>
        <BrowserRouter>
          <AmbientBackdrop />
          <AppMenu />
          <StudyNav />
          <RouteErrorBoundary>
            <Suspense fallback={<div className="route-loading" id="main-content">Loading Bibliosophia...</div>}>
              <div id="main-content">
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/scribe" element={<ScribePage />} />
                <Route path="/map" element={<MapReaderPage />} />
                <Route path="/reader" element={<BibleReaderPage />} />
                <Route path="/library" element={<LibraryPage />} />
                <Route path="/connections" element={<ConnectionsPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
              </div>
            </Suspense>
          </RouteErrorBoundary>
        </BrowserRouter>
      </ThemeProvider>
    </AuthProvider>
  )
}

export default App
