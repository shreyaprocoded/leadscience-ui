import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Input } from '../../components'
import { Logo } from '../../components/Logo'
import { usePageTitle } from '../../hooks/usePageTitle'
import { metaByPath } from '../../app/routeMeta'

/** Mock sign-in. Every path just navigates to /dashboard. */
export function LoginPage() {
  usePageTitle(metaByPath('/login')?.label ?? 'Sign in')
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [showForm, setShowForm] = useState(false)
  const go = () => navigate('/dashboard')
  const submit = (e: FormEvent) => { e.preventDefault(); go() }
  return (
    <div className="flex min-h-screen items-center justify-center bg-bg p-4">
      <div className="w-full max-w-sm space-y-4 rounded-card border border-border bg-surface p-6">
        <div className="flex justify-center"><Logo /></div>
        <h1 className="text-center text-lg font-semibold">Sign in</h1>
        <Button variant="primary" className="w-full" onClick={go}>Sign in with Google</Button>
        <div className="flex items-center gap-3 text-xs text-muted"><span className="h-px flex-1 bg-border" />or<span className="h-px flex-1 bg-border" /></div>
        {!showForm ? (
          <Button className="w-full" onClick={() => setShowForm(true)}>Use email and password</Button>
        ) : (
          <form onSubmit={submit} className="space-y-3">
            <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            <Input label="Password" type="password" value={pw} onChange={(e) => setPw(e.target.value)} />
            <Button type="submit" variant="primary" className="w-full">Sign in</Button>
          </form>
        )}
        <p className="text-center text-xs text-muted">Demo only. No credentials are checked or sent anywhere.</p>
      </div>
    </div>
  )
}
