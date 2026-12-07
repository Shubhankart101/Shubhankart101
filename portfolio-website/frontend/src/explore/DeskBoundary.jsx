import { Component, useEffect, useState } from 'react'

// Shown while the three.js chunk downloads; offers the legacy page when it takes too long.
export function DeskLoader({ onLegacy }) {
  const [slow, setSlow] = useState(false)
  useEffect(() => {
    if (!onLegacy) return undefined
    const timer = window.setTimeout(() => setSlow(true), 8000)
    return () => window.clearTimeout(timer)
  }, [onLegacy])
  return (
    <div className="desk-loader" role="status">
      <span>LOADING DESK</span>
      <span className="desk-loader-bar"><span /></span>
      {slow && <button type="button" className="hud-btn desk-loader-legacy" onClick={onLegacy}>Taking long? Open the legacy view</button>}
    </div>
  )
}

// Contains 3D failures (lost WebGL context, failed chunk load) so the rest of the page keeps working.
export class DeskBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error) {
    console.error('3D desk failed to start', error)
  }

  render() {
    if (!this.state.failed) return this.props.children
    const { onLegacy } = this.props
    return (
      <div className="desk-loader desk-failed" role="alert">
        <span>The 3D desk could not start on this device.</span>
        {onLegacy
          ? <button type="button" className="hud-btn" onClick={onLegacy}>Open the legacy view</button>
          : <button type="button" className="hud-btn" onClick={() => this.setState({ failed: false })}>Try again</button>}
      </div>
    )
  }
}
