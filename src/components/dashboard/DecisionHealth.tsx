import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { useNavigate } from 'react-router-dom'
import type { HealthStatus } from '../../types'
import { Panel } from '../ui/PageHeader'

const statusColor: Record<HealthStatus, string> = {
  Healthy: '#249B72',
  Watch: '#D99A35',
  'At Risk': '#E58A48',
  Broken: '#D95767',
  Critical: '#C94353',
}

interface Props {
  breakdown: { status: HealthStatus; count: number }[]
  total: number
}

export function DecisionHealth({ breakdown, total }: Props) {
  const navigate = useNavigate()
  const data = breakdown.map(b => ({ name: b.status, value: b.count, color: statusColor[b.status] }))

  return (
    <Panel title="Decision health" className="h-full">
      <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center">
        <div className="relative h-[190px] w-[190px] shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Tooltip
                cursor={false}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null
                  const p = payload[0].payload as { name: HealthStatus; value: number }
                  const pct = total ? Math.round((p.value / total) * 100) : 0
                  return (
                    <div className="rounded-lg border border-line bg-white px-3 py-2 text-[12px] shadow-[var(--shadow-pop)]">
                      <div className="font-semibold text-ink">{p.name}</div>
                      <div className="text-ink-muted">{p.value} decisions · {pct}%</div>
                    </div>
                  )
                }}
              />
              <Pie
                data={data}
                dataKey="value"
                nameKey="name"
                innerRadius={62}
                outerRadius={86}
                paddingAngle={2}
                strokeWidth={0}
                cornerRadius={4}
                isAnimationActive
              >
                {data.map((d, i) => (
                  <Cell
                    key={i}
                    fill={d.color}
                    className="cursor-pointer outline-none"
                    onClick={() => navigate(`/decisions?health=${encodeURIComponent(d.name)}`)}
                  />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-[30px] font-semibold leading-none text-ink tabular-nums">{total}</span>
            <span className="mt-1 text-[11px] font-medium uppercase tracking-wide text-ink-muted">decisions</span>
          </div>
        </div>

        <ul className="w-full flex-1 space-y-1">
          {breakdown.map(b => {
            const pct = total ? Math.round((b.count / total) * 100) : 0
            return (
              <li key={b.status}>
                <button
                  onClick={() => navigate(`/decisions?health=${encodeURIComponent(b.status)}`)}
                  className="group flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-canvas"
                >
                  <span className="h-2.5 w-2.5 shrink-0 rounded-[4px]" style={{ background: statusColor[b.status] }} />
                  <span className="flex-1 text-[13.5px] font-medium text-ink">{b.status}</span>
                  <span className="text-[13px] font-semibold text-ink tabular-nums">{b.count}</span>
                  <span className="w-9 text-right text-[12px] text-ink-muted tabular-nums">{pct}%</span>
                </button>
              </li>
            )
          })}
          <li className="pt-1 text-[11.5px] text-ink-muted">Click a segment to view matching decisions.</li>
        </ul>
      </div>
      <div className="sr-only" aria-live="polite">
        Decision health: {breakdown.map(b => `${b.status} ${b.count}`).join(', ')}
      </div>
    </Panel>
  )
}
