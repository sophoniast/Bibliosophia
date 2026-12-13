import { Component } from 'react'

/**
 * Isolates map rendering failures so Hub / Reader / Scribe stay usable.
 * Prefer local recovery (2D fallback / retry) over the app-wide Recovery Mode.
 */
export default class MapErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = {
      hasError: false,
      message: '',
      remountKey: 0,
    }
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'The map failed to render.',
    }
  }

  componentDidCatch(error) {
    console.error('Bibliosophia map error', error)
    this.props.onError?.(error)
  }

  handleRetry = () => {
    this.setState((state) => ({
      hasError: false,
      message: '',
      remountKey: state.remountKey + 1,
    }))
    this.props.onRetry?.()
  }

  handleFallback = () => {
    this.setState((state) => ({
      hasError: false,
      message: '',
      remountKey: state.remountKey + 1,
    }))
    this.props.onForceFallback?.()
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="map-local-error" role="alert">
          <p className="section-kicker">Map recovery</p>
          <h2>The map could not start.</h2>
          <p>
            Your navigation and other sections still work. You can retry the 3D map
            or continue with the optimized 2D view.
          </p>
          <div className="map-local-error-actions">
            <button type="button" onClick={this.handleRetry}>
              Try Again
            </button>
            <button type="button" className="is-secondary" onClick={this.handleFallback}>
              Use 2D map
            </button>
          </div>
          {import.meta.env.DEV && this.state.message ? (
            <p className="map-local-error-detail">{this.state.message}</p>
          ) : null}
        </div>
      )
    }

    return (
      <div className="map-error-boundary-host" key={this.state.remountKey}>
        {this.props.children}
      </div>
    )
  }
}
