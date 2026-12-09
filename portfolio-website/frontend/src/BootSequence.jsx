import { useEffect, useState } from 'react'

const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

// Counts up like a BIOS memory test.
export function MemoryTest({ totalKb = 640 }) {
  const [kb, setKb] = useState(() => (reduced() ? totalKb : 0))
  useEffect(() => {
    if (kb >= totalKb) return undefined
    const id = window.setTimeout(() => setKb((value) => Math.min(totalKb, value + 16 + Math.floor(Math.random() * 24))), 55)
    return () => window.clearTimeout(id)
  }, [kb, totalKb])
  return <span>{`MEMORY TEST: ${String(kb).padStart(4, '\u00a0')}K${kb >= totalKb ? ' OK' : ''}`}</span>
}

// A believable progress readout: steps complete at uneven intervals, the bar and percentage follow them,
// and the last step stays busy until the parent moves on.
export function LoadingSteps({ steps, stepMs = 1300, label }) {
  const [index, setIndex] = useState(() => (reduced() ? steps.length - 1 : 0))
  useEffect(() => {
    if (index >= steps.length - 1) return undefined
    const id = window.setTimeout(() => setIndex((value) => value + 1), stepMs * (0.55 + Math.random() * 0.9))
    return () => window.clearTimeout(id)
  }, [index, steps.length, stepMs])

  const percent = Math.min(99, Math.round(((index + 0.5) / steps.length) * 100))
  return (
    <div className="sw-seq">
      <div className="sw-seq-head" aria-hidden="true">
        <span>{label}</span>
        <span className="sw-seq-pct">{percent}%</span>
        <span className="sw-hdd" title="Disk activity" />
      </div>
      <div className="sw-seq-meter" aria-hidden="true"><i style={{ width: `${percent}%` }} /></div>
      <ol className="sw-seq-list" aria-label={label}>
        {steps.slice(0, index + 1).map((step, position) => (
          <li key={step} className={position < index ? 'is-done' : 'is-current'}>
            <span aria-hidden="true">{position < index ? '[ OK ]' : '[ .. ]'}</span> {step}
          </li>
        ))}
      </ol>
    </div>
  )
}
