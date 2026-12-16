import { Component, Suspense } from 'react'
import { Loader2, X } from 'lucide-react'
import { useEscapeKey } from '../utils/useEscapeKey.js'
import { useModalFocus } from '../utils/useModalFocus.js'

function ModalLoading({ onClose }) {
  useEscapeKey(onClose)
  return (
    <div className="modal" onMouseDown={onClose}>
      <div
        className="modal__card modal__card--compact"
        onMouseDown={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Loading"
      >
        <div className="modal__status">
          <Loader2 size={18} className="spin" aria-hidden="true" />
          <span>Loading…</span>
        </div>
      </div>
    </div>
  )
}

function ModalLoadError({ onClose, onRetry }) {
  useEscapeKey(onClose)
  const dialogRef = useModalFocus()
  return (
    <div className="modal" onMouseDown={onClose}>
      <div
        ref={dialogRef}
        className="modal__card modal__card--compact"
        onMouseDown={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-load-error-title"
      >
        <header className="modal__head">
          <div>
            <h2 id="modal-load-error-title">Couldn't open this dialog</h2>
            <p>Check your connection and try again.</p>
          </div>
          <button type="button" className="modal__close" onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </header>
        <footer className="modal__foot">
          <button type="button" className="btn btn--ghost" onClick={onClose}>Close</button>
          <button type="button" className="btn btn--primary" onClick={onRetry}>Try again</button>
        </footer>
      </div>
    </div>
  )
}

class ModalBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { failed: false }
  }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error) {
    console.error('Lazy modal error:', error)
  }

  render() {
    if (this.state.failed) {
      return (
        <ModalLoadError
          onClose={this.props.onClose}
          onRetry={() => this.setState({ failed: false })}
        />
      )
    }
    return this.props.children
  }
}

// Wraps a lazy-loaded modal with immediate visual feedback on slow links and an isolated error
// boundary so a failed chunk fetch never crashes the page behind the dialog.
export default function LazyModal({ onClose, children }) {
  return (
    <ModalBoundary onClose={onClose}>
      <Suspense fallback={<ModalLoading onClose={onClose} />}>
        {children}
      </Suspense>
    </ModalBoundary>
  )
}
