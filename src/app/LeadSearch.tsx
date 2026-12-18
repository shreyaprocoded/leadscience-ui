import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search } from 'lucide-react'
import { useFixtures } from '../hooks/useFixtures'
import { LEAD_SEARCH_ID } from './providers/ShortcutsProvider'

type Mode = 'Lead ID' | 'Email' | 'Phone'

export function LeadSearch() {
  const [mode, setMode] = useState<Mode>('Lead ID')
  const [q, setQ] = useState('')
  const [missing, setMissing] = useState(false)
  const { leads } = useFixtures()
  const navigate = useNavigate()

  useEffect(() => setMissing(false), [q, mode])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const needle = q.trim().toLowerCase()
    if (!needle) return
    const hit = leads.find((l) =>
      mode === 'Lead ID' ? l.id.toLowerCase() === needle || l.id.toLowerCase().startsWith(needle) : mode === 'Email' ? l.email.toLowerCase() === needle : l.phone === needle,
    )
    if (hit) {
      setQ('')
      navigate(`/leads/${hit.id}`)
    } else setMissing(true)
  }

  return (
    <form onSubmit={submit} className="relative flex" role="search">
      <select aria-label="Search by" value={mode} onChange={(e) => setMode(e.target.value as Mode)} className="ctl h-8 rounded-r-none border-r-0 pr-6 text-xs">
        <option>Lead ID</option>
        <option>Email</option>
        <option>Phone</option>
      </select>
      <div className="relative">
        <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" aria-hidden />
        <input
          id={LEAD_SEARCH_ID}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={`Search ${mode.toLowerCase()}`}
          className="ctl h-8 w-48 rounded-l-none pl-7 md:w-64"
          aria-label="Search lead"
        />
      </div>
      {missing && (
        <div role="alert" className="pop absolute right-0 top-full z-40 mt-1 rounded-card border border-border bg-surface px-3 py-2 text-sm shadow-menu">No lead found</div>
      )}
    </form>
  )
}
