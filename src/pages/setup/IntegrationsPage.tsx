import { useState } from 'react'
import { PlugZap } from 'lucide-react'
import { Button, Card, DataTable, Modal, PageShell, StatusPill, Toggle, type Column } from '../../components'
import { useToast } from '../../app/providers/ToastProvider'
import { useFixtures, useLocalList } from '../../hooks/useFixtures'
import { formatIST } from '../../lib/time'
import type { Integration, IntegrationCall } from '../../types'

export function IntegrationsPage() {
  const fixtures = useFixtures()
  const toast = useToast()
  const [integrations, setIntegrations] = useLocalList<Integration>(fixtures.integrations)
  const [testing, setTesting] = useState<Integration | null>(null)
  const nameOf = (id: string) => integrations.find((i) => i.id === id)?.name ?? id

  const setEnabled = (it: Integration, enabled: boolean) => {
    const status: Integration['status'] = enabled ? 'STUB' : 'OFF'
    setIntegrations((l) => l.map((x) => (x.id === it.id ? { ...x, enabled, status } : x)))
    toast({ title: `${it.name} set to ${status} (demo)` })
  }

  const columns: Column<IntegrationCall>[] = [
    { id: 'at', header: 'Time (IST)', cell: (c) => <span className="num whitespace-nowrap">{formatIST(c.at)}</span>, csv: (c) => formatIST(c.at) },
    { id: 'integration', header: 'Integration', cell: (c) => nameOf(c.integrationId) },
    { id: 'request', header: 'Request', cell: (c) => <span className="font-mono text-xs">{c.request}</span> },
    { id: 'result', header: 'Result', cell: (c) => <StatusPill status={c.result} /> },
    { id: 'ms', header: 'ms', align: 'right', cell: (c) => <span className="num">{c.ms}</span> },
  ]

  return (
    <PageShell description="Third-party checks run during lead processing. In this demo they only run as stubs, so no request leaves the browser.">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {integrations.map((it) => (
          <Card
            key={it.id}
            title={<span className="flex items-center gap-2">{it.name} <StatusPill status={it.status} /></span>}
            actions={<Toggle label="Enable stub" checked={it.enabled} onChange={(v) => setEnabled(it, v)} />}
          >
            <p className="text-sm text-muted">{it.description}</p>
            <Button className="mt-3" icon={PlugZap} onClick={() => setTesting(it)}>Test connection</Button>
          </Card>
        ))}
      </div>

      <Card title="Call log" padded={false}>
        <DataTable columns={columns} rows={fixtures.integrationCalls} rowKey={(c) => c.id} emptyText="No calls logged." className="rounded-none border-0" />
      </Card>

      <Modal
        open={testing !== null}
        onClose={() => setTesting(null)}
        title={testing ? `Test connection: ${testing.name}` : 'Test connection'}
        size="sm"
        footer={<Button variant="primary" onClick={() => setTesting(null)}>Close</Button>}
      >
        <p className="text-sm">Stub: no request sent</p>
        <p className="mt-1 text-xs text-muted">The demo never contacts {testing?.name ?? 'the integration'}.</p>
      </Modal>
    </PageShell>
  )
}
