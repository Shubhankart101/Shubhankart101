import { useEffect, useState } from 'react'
import { Pause, Play, RotateCcw } from 'lucide-react'
import { getProjectTrace } from '../data/traces'

export function TraceStepper({ project, compact = false }) {
  const trace = getProjectTrace(project)
  const [activeIndex, setActiveIndex] = useState(0)
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    if (!playing || !trace) return undefined
    const timer = window.setInterval(() => {
      setActiveIndex((current) => {
        if (current >= trace.nodes.length - 1) {
          setPlaying(false)
          return current
        }
        return current + 1
      })
    }, 900)
    return () => window.clearInterval(timer)
  }, [playing, trace])

  if (!trace) return null
  const current = trace.nodes[activeIndex] || trace.nodes[0]

  return (
    <div className={compact ? 's7-trace' : 'trace-stepper'} aria-label="Execution trace stepper">
      <div className="trace-head">
        <span className="trace-kind">{trace.kindLabel}</span>
        <div className="trace-controls">
          <button
            type="button"
            className={compact ? 's7-btn' : 'workbench-pill'}
            onClick={() => {
              setPlaying(false)
              setActiveIndex((idx) => Math.max(0, idx - 1))
            }}
            disabled={activeIndex === 0}
          >
            Prev step
          </button>
          <button
            type="button"
            className={compact ? 's7-btn' : 'workbench-pill'}
            onClick={() => {
              if (!playing && activeIndex >= trace.nodes.length - 1) setActiveIndex(0)
              setPlaying((p) => !p)
            }}
          >
            {playing ? <><Pause size={12} /> Pause</> : <><Play size={12} /> Replay trace</>}
          </button>
          <button
            type="button"
            className={compact ? 's7-btn' : 'workbench-pill'}
            onClick={() => {
              setPlaying(false)
              setActiveIndex((idx) => Math.min(trace.nodes.length - 1, idx + 1))
            }}
            disabled={activeIndex >= trace.nodes.length - 1}
          >
            Next step
          </button>
          <button
            type="button"
            className={compact ? 's7-btn' : 'workbench-pill'}
            onClick={() => {
              setPlaying(false)
              setActiveIndex(0)
            }}
            aria-label="Reset trace"
          >
            <RotateCcw size={12} />
          </button>
        </div>
      </div>

      <div className="trace-pipeline" role="group" aria-label="Execution nodes">
        {trace.nodes.map((node, index) => (
          <button
            key={node.node}
            type="button"
            className={`trace-node ${index === activeIndex ? 'is-active' : index < activeIndex ? 'is-done' : ''}`}
            aria-pressed={index === activeIndex}
            onClick={() => {
              setPlaying(false)
              setActiveIndex(index)
            }}
          >
            <span>0{node.step}</span>
            <b>{node.node}</b>
          </button>
        ))}
      </div>

      <div className="trace-readout">
        <p><strong>{current.node}:</strong> {current.detail}</p>
        <pre><code>{JSON.stringify(current.delta, null, 2)}</code></pre>
      </div>
    </div>
  )
}
