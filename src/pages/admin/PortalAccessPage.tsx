import { useState, type FormEvent } from 'react'
import { Button, Card, Input, PageShell } from '../../components'
import { useToast } from '../../app/providers/ToastProvider'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const EMPTY = { userId: '', email: '' }

export function PortalAccessPage() {
  const toast = useToast()
  const [values, setValues] = useState(EMPTY)
  const [errors, setErrors] = useState<Partial<Record<keyof typeof EMPTY, string>>>({})

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const userId = values.userId.trim()
    const email = values.email.trim()
    const next: typeof errors = {}
    if (!userId) next.userId = 'User ID is required.'
    if (!email) next.email = 'Owner email is required.'
    else if (!EMAIL.test(email)) next.email = 'Enter a valid email address.'
    setErrors(next)
    if (Object.keys(next).length) return
    toast({ title: 'Portal access granted (demo)', body: `${userId} · ${email}` })
    setValues(EMPTY)
  }

  return (
    <PageShell description="Give a buyer or publisher contact access to their portal.">
      <Card className="max-w-md">
        <form onSubmit={submit} noValidate className="space-y-3">
          <Input label="User ID" value={values.userId} error={errors.userId} placeholder="for example usr-1042" onChange={(e) => setValues({ ...values, userId: e.target.value })} />
          <Input label="Owner email" type="email" value={values.email} error={errors.email} placeholder="name@example.com" onChange={(e) => setValues({ ...values, email: e.target.value })} />
          <Button type="submit" variant="primary">Grant portal access</Button>
        </form>
      </Card>
    </PageShell>
  )
}
