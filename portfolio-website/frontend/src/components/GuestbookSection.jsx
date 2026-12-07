import { useEffect, useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { addGuestbookEntry, getGuestbook } from '../api'

export function GuestbookSection() {
  const [entries, setEntries] = useState([])
  const [author, setAuthor] = useState('')
  const [badge, setBadge] = useState('ENGINEER')
  const [note, setNote] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [feedback, setFeedback] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    getGuestbook?.({ signal: controller.signal })
      ?.then((data) => {
        if (Array.isArray(data)) setEntries(data)
      })
      .catch(() => {})
    return () => controller.abort()
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (submitting) return
    setSubmitting(true)
    setFeedback('')
    try {
      const updated = await addGuestbookEntry?.({ author, badge, note })
      if (Array.isArray(updated)) setEntries(updated)
      setAuthor('')
      setNote('')
      setFeedback('Thanks for signing the guestbook!')
    } catch (err) {
      setFeedback(err?.message || 'Unable to sign guestbook right now.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="section-wrap guestbook-section" id="guestbook" aria-labelledby="guestbook-heading">
      <div className="arch-head">
        <div>
          <p className="eyebrow">SECTION 08 / GUESTBOOK</p>
          <h2 id="guestbook-heading">Sign the Desk Guestbook</h2>
        </div>
        <p className="arch-lead">Drop feedback on a project or leave a visitor signature — synced with System 7.</p>
      </div>

      <div className="guestbook-layout">
        <form className="mac-window guestbook-form" data-title="guestbook.sh" onSubmit={handleSubmit}>
          <div className="form-row">
            <label htmlFor="gb-author">
              Visitor name
              <input
                id="gb-author"
                type="text"
                maxLength={40}
                placeholder="Alex / Ops Lead"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                required
              />
            </label>
            <label htmlFor="gb-badge">
              Visitor role
              <select id="gb-badge" value={badge} onChange={(e) => setBadge(e.target.value)}>
                <option value="ENGINEER">ENGINEER</option>
                <option value="RECRUITER">RECRUITER</option>
                <option value="BUILDER">BUILDER</option>
                <option value="VISITOR">VISITOR</option>
              </select>
            </label>
          </div>
          <label htmlFor="gb-note">
            Guestbook note
            <textarea
              id="gb-note"
              rows={3}
              maxLength={180}
              placeholder="Clean pipeline setup — enjoyed poking the Macintosh terminal!"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              required
            />
          </label>
          <div className="guestbook-actions">
            <button type="submit" className="button button-dark" disabled={submitting}>
              {submitting ? 'Signing...' : 'Sign Guestbook'} <ArrowUpRight size={16} />
            </button>
            {feedback && <span className="guestbook-feedback" role="status">{feedback}</span>}
          </div>
        </form>

        <div className="mac-window guestbook-wall" data-title={`signatures.log (${entries.length})`} aria-live="polite">
          <ul className="guestbook-list">
            {entries.slice(0, 8).map((entry) => (
              <li key={entry.id} className="guestbook-entry">
                <div className="guestbook-entry-top">
                  <strong>{entry.author}</strong>
                  <span className="arch-chip">{entry.badge}</span>
                </div>
                <p>{entry.note}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
