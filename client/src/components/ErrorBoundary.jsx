import { Component } from 'react'

// Catches render or lazy-chunk failures so the screen shows a recovery option instead of going blank.
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('Unhandled UI error:', error, info)
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <main className="error-fallback" role="alert">
        <div className="error-fallback__card">
          <h1>Something went wrong</h1>
          <p>This page ran into an unexpected error. Reload to try again.</p>
          <div className="error-fallback__actions">
            <button type="button" className="error-fallback__btn" onClick={() => window.location.reload()}>
              Reload page
            </button>
            <button
              type="button"
              className="error-fallback__btn error-fallback__btn--ghost"
              onClick={() => window.location.assign('/')}
            >
              Go to sign in
            </button>
          </div>
        </div>
      </main>
    )
  }
}
