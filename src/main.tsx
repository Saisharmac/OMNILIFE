import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './styles.css'
import './vr-motion.css'

type BoundaryState = { error: Error | null }
class AppBoundary extends React.Component<React.PropsWithChildren, BoundaryState> {
  state: BoundaryState = { error: null }
  static getDerivedStateFromError(error: Error): BoundaryState { return { error } }
  componentDidMount() {
    document.getElementById('root')?.setAttribute('data-app-mounted', 'true')
  }
  componentDidCatch(error: Error) {
    console.error('OMNILIFE startup/render error:', error)
  }
  render() {
    if (this.state.error) {
      return <main style={{minHeight:'100vh',padding:'28px 20px',display:'grid',placeItems:'center',background:'#090d14',color:'#e8f7ff',fontFamily:'system-ui'}}>
        <section style={{width:'min(520px,100%)',padding:24,border:'1px solid #31536c',borderRadius:20,background:'linear-gradient(145deg,#14263a,#0b1320)',boxShadow:'0 20px 70px #0009'}}>
          <div style={{color:'#54e5ff',letterSpacing:3,fontSize:11,fontWeight:700}}>OMNILIFE · RECOVERY MODE</div>
          <h1 style={{fontSize:24,margin:'12px 0'}}>The app could not finish opening.</h1>
          <p style={{color:'#a9bdcf',lineHeight:1.6}}>Your locally saved data has not been deleted by this error. Reload the app to try again. Do not clear site storage.</p>
          <pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',fontSize:11,color:'#fda4af',background:'#090f19',padding:12,borderRadius:10}}>{this.state.error.message}</pre>
          <button onClick={() => window.location.reload()} style={{marginTop:8,padding:'12px 18px',border:0,borderRadius:10,background:'linear-gradient(120deg,#38bdf8,#7163df)',color:'#06111d',fontWeight:700}}>Reload OMNILIFE</button>
        </section>
      </main>
    }
    return this.props.children
  }
}

const rootElement = document.getElementById('root')
if (!rootElement) throw new Error('OMNILIFE root element is missing.')
ReactDOM.createRoot(rootElement).render(
  <React.StrictMode><AppBoundary><App /></AppBoundary></React.StrictMode>
)

// This app is local-first and online-hosted. Avoid stale shell interception after
// deployment; unregister older workers and remove only OMNILIFE shell caches.
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.getRegistrations()
      .then(registrations => Promise.all(registrations.map(registration => registration.unregister())))
      .catch(error => console.warn('Could not unregister old app worker:', error))
    if ('caches' in window) {
      caches.keys()
        .then(keys => Promise.all(keys.filter(key => key.startsWith('omnilife-shell-')).map(key => caches.delete(key))))
        .catch(error => console.warn('Could not clear old app shell cache:', error))
    }
  })
}
