import { Checkbox } from '../../components'
import { RIGHTS, type AccessModule, type ModuleId, type Right } from '../../types'

const RIGHT_LABEL: Record<Right, string> = { view: 'View', edit: 'Edit', export: 'Export', admin: 'Admin' }

/** Rows = modules, columns = rights. `locked` renders every box checked and disabled (Admin role). */
export function RightsMatrix({ modules, rights, locked, onChange }: {
  modules: AccessModule[]
  rights: Record<ModuleId, Right[]>
  locked?: boolean
  onChange: (next: Record<ModuleId, Right[]>) => void
}) {
  const toggle = (m: ModuleId, r: Right, on: boolean) => {
    const cur = rights[m] ?? []
    const next = on ? RIGHTS.filter((x) => x === r || cur.includes(x)) : cur.filter((x) => x !== r)
    onChange({ ...rights, [m]: next })
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="h-10 border-b border-border text-left text-xs font-medium text-muted">
            <th scope="col" className="px-4 font-medium">Module</th>
            {RIGHTS.map((r) => (
              <th key={r} scope="col" className="w-24 px-4 text-center font-medium">{RIGHT_LABEL[r]}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {modules.map((m) => (
            <tr key={m.id} className="h-10 border-b border-border last:border-0">
              <th scope="row" className="px-4 text-left font-normal">
                {m.name} <span className="ml-1 font-mono text-2xs text-muted">{m.id}</span>
              </th>
              {RIGHTS.map((r) => (
                <td key={r} className="px-4 text-center">
                  <Checkbox
                    label={`${m.name}: ${RIGHT_LABEL[r]}`}
                    checked={locked || (rights[m.id] ?? []).includes(r)}
                    disabled={locked}
                    onChange={(on) => toggle(m.id, r, on)}
                    className="[&>span]:sr-only"
                  />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
