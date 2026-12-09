export function Icon({ kind }) {
  const common = { width: 32, height: 32, viewBox: '0 0 16 16', shapeRendering: 'crispEdges', 'aria-hidden': true }
  if (kind === 'folder') return <svg {...common}><path d="M1.5 4.5h5l1 1h7v8h-13z" fill="#fff" stroke="#000" /><path d="M1.5 6.5h13" stroke="#000" /></svg>
  if (kind === 'doc') return <svg {...common}><path d="M3.5 1.5h6l3 3v10h-9z" fill="#fff" stroke="#000" /><path d="M9.5 1.5v3h3M5 8.5h6M5 10.5h6M5 12.5h4" stroke="#000" /></svg>
  if (kind === 'terminal') return <svg {...common}><path d="M1.5 2.5h13v11h-13z" fill="#111" stroke="#000" /><path d="M4 6l2 2-2 2M8 10.5h3" stroke="#6fe65f" fill="none" /></svg>
  if (kind === 'trash') return <svg {...common}><path d="M3.5 4.5h9l-1 10h-7z" fill="#fff" stroke="#000" /><path d="M2.5 3.5h11M6 2.5h4M6 6.5v6M8 6.5v6M10 6.5v6" stroke="#000" /></svg>
  if (kind === 'loop') return <svg {...common}><path d="M4.5 5.5a2.5 2.5 0 1 0 0 5c2 0 5-5 7-5a2.5 2.5 0 1 1 0 5c-2 0-5-5-7-5z" fill="none" stroke="#000" /><path d="M2 8h1M13 8h1" stroke="#008080" /></svg>
  if (kind === 'chart') return <svg {...common}><path d="M1.5 1.5h13v13h-13z" fill="#fff" stroke="#000" /><path d="M4 12V8M7 12V5M10 12V9M12.5 12V4" stroke="#008080" strokeWidth="2" /></svg>
  if (kind === 'music') return <svg {...common}><path d="M6.5 3.5l7-2v9" fill="none" stroke="#000" /><path d="M6.5 3.5v9" stroke="#000" /><path d="M3.5 11.5h3v3h-3zM10.5 9.5h3v3h-3z" fill="#111" /></svg>
  if (kind === 'mail') return <svg {...common}><path d="M1.5 3.5h13v9h-13z" fill="#fff" stroke="#000" /><path d="M1.5 3.5l6.5 5 6.5-5" fill="none" stroke="#000" /></svg>
  if (kind === 'cert') return <svg {...common}><path d="M1.5 2.5h13v9h-13z" fill="#fff" stroke="#000" /><path d="M4 5.5h8M4 7.5h5" stroke="#000" /><path d="M10.5 9.5h3v3l-1.5-1-1.5 1z" fill="#c8402f" stroke="#000" /></svg>
  if (kind === 'map') return <svg {...common}><rect x="1.5" y="1.5" width="4" height="4" fill="#008080" stroke="#000" /><rect x="10.5" y="1.5" width="4" height="4" fill="#fff" stroke="#000" /><rect x="6" y="10.5" width="4" height="4" fill="#e2632b" stroke="#000" /><path d="M5.5 3.5h5M8 5.5v5" stroke="#000" /></svg>
  if (kind === 'saver') return <svg {...common}><path d="M1.5 1.5h13v10h-13z" fill="#070907" stroke="#000" /><path d="M8 3.5l.9 2h2.1l-1.7 1.3.7 2.1L8 7.6 6 8.9l.7-2.1L5 5.5h2.1z" fill="#c8402f" /><path d="M5.5 11.5v2h5v-2M4 14.5h8" stroke="#000" fill="#fff" /></svg>
  return <svg {...common}><path d="M2.5 2.5h10l1 1v10h-11z" fill="#fff" stroke="#000" /><path d="M5 2.5h6v4h-6z" fill="#111" /><path d="M4.5 9.5h7v4h-7z" fill="#e9e3d1" stroke="#000" /></svg>
}

// Finder semantics: one click selects, a second click (or double-click / Enter) opens.
export function IconButton({ id, label, kind, selected, onSelect, onOpen }) {
  return (
    <button
      type="button"
      className={`s7-icon${selected ? ' is-selected' : ''}`}
      onClick={() => (selected ? onOpen(id) : onSelect(id))}
      onDoubleClick={() => onOpen(id)}
      onKeyDown={(event) => event.key === 'Enter' && (event.preventDefault(), onOpen(id))}
    >
      <Icon kind={kind} />
      <span>{label}</span>
    </button>
  )
}
