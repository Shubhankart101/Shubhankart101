import { useEffect, useRef, useState } from 'react'
import { completeShellInput, HOME, prompt, runShell } from './shell.js'

export default function MacTerminal({ projects, profile, secrets, incident, onAction, autoFocus = true }) {
  const [cwd, setCwd] = useState(HOME)
  const [lines, setLines] = useState(['MacTerminal 1.0 — type "help", "drill", ask "<q>", or press Tab.'])
  const [value, setValue] = useState('')
  const [history, setHistory] = useState([])
  const [historyIndex, setHistoryIndex] = useState(-1)
  const inputRef = useRef(null)
  const logRef = useRef(null)

  useEffect(() => { if (autoFocus) inputRef.current?.focus({ preventScroll: true }) }, [autoFocus])
  useEffect(() => { if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight }, [lines])

  function submit(event) {
    event.preventDefault()
    const output = runShell(value, { cwd, projects, profile, secrets, incident })
    if (value.trim()) setHistory((current) => [...current, value])
    setHistoryIndex(-1)
    setValue('')
    if (output.action?.type === 'clear') { setLines([]); return }
    setLines((current) => [...current, `${prompt(cwd)} ${value}`, ...output.lines].slice(-80))
    setCwd(output.cwd)
    if (output.action) onAction?.(output.action)
  }

  function onKeyDown(event) {
    if (event.key === 'Tab') {
      event.preventDefault()
      const completion = completeShellInput(value, { cwd, projects })
      if (completion.next !== value) {
        setValue(completion.next)
      } else if (completion.matches.length > 1) {
        setLines((current) => [...current, `${prompt(cwd)} ${value}`, completion.matches.slice(0, 12).join('  ')].slice(-80))
      }
      return
    }
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
    event.preventDefault()
    if (!history.length) return
    const next = event.key === 'ArrowUp'
      ? (historyIndex < 0 ? history.length - 1 : Math.max(0, historyIndex - 1))
      : (historyIndex < 0 ? -1 : historyIndex + 1)
    const index = next >= history.length ? -1 : next
    setHistoryIndex(index)
    setValue(index < 0 ? '' : history[index])
  }

  return (
    <div className="mac-terminal" onClick={() => inputRef.current?.focus({ preventScroll: true })}>
      {incident?.active && (
        <div className="terminal-alert" role="status">
          PAGER ALERT: Run &quot;kubectl describe pod&quot; or &quot;terraform plan&quot;, then &quot;resolve&quot;
        </div>
      )}
      <div className="terminal-log" ref={logRef} aria-live="polite">
        {lines.map((line, index) => <p key={index}>{line || '\u00a0'}</p>)}
      </div>
      <form className="terminal-input" onSubmit={submit}>
        <span className="terminal-prompt" aria-hidden="true">{prompt(cwd)}</span>
        <input ref={inputRef} value={value} onChange={(event) => setValue(event.target.value)} onKeyDown={onKeyDown} aria-label="Terminal command" autoComplete="off" spellCheck="false" />
      </form>
    </div>
  )
}
