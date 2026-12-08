'use client'

import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatDate, formatValue } from '../lib/exercises.js'

const shortDate = (iso) => {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

/** Line chart of one exercise's results with a dashed target line. */
export default function ExerciseChart({ stats }) {
  const { ex, list, target } = stats
  if (list.length < 2) {
    return <p className="chart-empty muted small">Log at least two results to see a trend.</p>
  }

  const data = list.map((r) => ({ date: r.result_date, value: Number(r.value) }))
  const values = data.map((d) => d.value).concat(target ? [target] : [])
  const min = Math.min(...values)
  const max = Math.max(...values)
  const pad = Math.max(1, (max - min) * 0.12)
  let domain = [Math.max(0, Math.floor(min - pad)), Math.ceil(max + pad)]
  let ticks
  if (ex.unit === 'seconds') {
    // Round time ticks (e.g. every 30 s or 1 min) so the axis reads 14:00, 14:30 …
    const step = [15, 30, 60, 120, 300].find((s) => (domain[1] - domain[0]) / s <= 5) ?? 600
    domain = [Math.floor(domain[0] / step) * step, Math.ceil(domain[1] / step) * step]
    ticks = []
    for (let t = domain[0]; t <= domain[1]; t += step) ticks.push(t)
  }
  const fmt = (v) => formatValue(v, ex.unit)

  return (
    <div className="chart" role="img" aria-label={`${ex.name} results over time${target ? `, target ${fmt(target)}` : ''}`}>
      <ResponsiveContainer width="100%" height={180}>
        <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
          <CartesianGrid stroke="var(--grid)" vertical={false} />
          <XAxis dataKey="date" tickFormatter={shortDate} tick={{ fill: 'var(--muted)', fontSize: 12 }} tickLine={false} axisLine={{ stroke: 'var(--grid)' }} minTickGap={24} />
          <YAxis domain={domain} ticks={ticks}tickFormatter={fmt} tick={{ fill: 'var(--muted)', fontSize: 12 }} tickLine={false} axisLine={false} width={44} />
          <Tooltip
            formatter={(v) => [ex.unit === 'reps' ? `${fmt(v)} reps` : fmt(v), ex.short]}
            labelFormatter={formatDate}
            contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text)' }}
          />
          {target && (
            <ReferenceLine
              y={target}
              stroke="var(--target)"
              strokeDasharray="5 4"
              label={{ value: `Target ${fmt(target)}`, position: 'insideTopRight', fill: 'var(--target)', fontSize: 12 }}
            />
          )}
          <Line type="monotone" dataKey="value" stroke={`var(--c-${ex.id})`} strokeWidth={2.5} dot={{ r: 3, fill: `var(--c-${ex.id})` }} activeDot={{ r: 5 }} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
