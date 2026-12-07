import { Button, Kbd, Modal } from '../components'
import { useFixtures } from '../hooks/useFixtures'
import { useToast } from './providers/ToastProvider'
import { useShellUi } from './providers/ShortcutsProvider'

export function ToursModal() {
  const { toursOpen, setToursOpen } = useShellUi()
  const { tours } = useFixtures()
  const toast = useToast()
  return (
    <Modal open={toursOpen} onClose={() => setToursOpen(false)} title="Take a tour">
      <ul className="divide-y divide-border">
        {tours.map((t) => (
          <li key={t.id} className="flex items-center justify-between gap-3 py-2.5">
            <div>
              <div className="font-medium">{t.name}</div>
              <div className="text-xs text-muted">{t.summary}</div>
            </div>
            <Button size="sm" onClick={() => { toast({ title: 'Tour started (demo)', body: t.name, tone: 'info' }); setToursOpen(false) }}>Start</Button>
          </li>
        ))}
      </ul>
    </Modal>
  )
}

export function ShortcutsModal() {
  const { shortcutsOpen, setShortcutsOpen } = useShellUi()
  const { shortcuts } = useFixtures()
  return (
    <Modal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} title="Keyboard shortcuts" size="sm">
      <dl className="space-y-2">
        {shortcuts.map((s) => (
          <div key={s.keys} className="flex items-center justify-between gap-3">
            <dt className="text-sm">{s.description}</dt>
            <dd><Kbd>{s.keys}</Kbd></dd>
          </div>
        ))}
      </dl>
    </Modal>
  )
}
