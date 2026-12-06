import { useLayoutEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { describe, expect, it, vi } from 'vitest'
import { act, render, screen } from '@testing-library/react'

const r3fState = vi.hoisted(() => ({
  invalidate: vi.fn(),
  frames: [],
  size: { width: 800, height: 600 },
}))

vi.mock('@react-three/fiber', () => ({
  useThree: (selector) => selector(r3fState),
  useFrame: (callback) => {
    useLayoutEffect(() => {
      r3fState.frames.push(callback)
      return () => {
        r3fState.frames = r3fState.frames.filter((entry) => entry !== callback)
      }
    }, [callback])
  },
}))

vi.mock('@react-three/drei', () => ({
  Html: function MockHtml({ children }) {
    const rootRef = useRef(null)
    useLayoutEffect(() => {
      const portal = document.createElement('div')
      document.body.appendChild(portal)
      const root = createRoot(portal)
      rootRef.current = root
      return () => {
        queueMicrotask(() => {
          root.unmount()
          portal.remove()
        })
      }
    }, [])
    useLayoutEffect(() => {
      rootRef.current?.render(children)
    }, [children])
    return null
  },
  Outlines: () => null,
  RoundedBox: () => null,
}))

import { DeskHtml } from './kit.jsx'

describe('DeskHtml portal synchronization', () => {
  it('hides transformed Html overlay until async createRoot commits and a demand frame runs', async () => {
    r3fState.invalidate.mockClear()
    r3fState.frames = []

    await act(async () => {
      render(
        <DeskHtml visible>
          <span>System 7 Screen</span>
        </DeskHtml>,
      )
    })

    const label = screen.getByText('System 7 Screen')
    expect(label.parentElement).toHaveStyle({ visibility: 'hidden' })
    expect(r3fState.invalidate).toHaveBeenCalled()

    // Simulate one frameloop="demand" render tick executing registered useFrame callbacks.
    await act(async () => {
      [...r3fState.frames].forEach((frame) => frame(r3fState, 0.016))
    })

    expect(screen.getByText('System 7 Screen').parentElement).toHaveStyle({ visibility: 'visible' })
  })
})
