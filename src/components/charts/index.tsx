import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useTranslation } from 'react-i18next'
import { useTheme } from '@/contexts/ThemeContext'
import { CHART_COLORS } from '@/lib/analytics'
import { formatINR } from '@/lib/utils'

const axisStyle = { fontSize: 11 }

function useChartTheme() {
  const { resolved } = useTheme()
  const dark = resolved === 'dark'
  return {
    dark,
    grid: dark ? '#1e293b' : '#e2e8f0',
    text: dark ? '#94a3b8' : '#64748b',
    tooltipBg: dark ? '#0f172a' : '#ffffff',
    tooltipBorder: dark ? '#334155' : '#e2e8f0',
  }
}

function ChartTooltip({
  active,
  payload,
  label,
  money = true,
}: {
  active?: boolean
  payload?: { name: string; value: number; color?: string }[]
  label?: string
  money?: boolean
}) {
  const theme = useChartTheme()
  if (!active || !payload?.length) return null
  return (
    <div
      className="rounded-lg border px-3 py-2 text-xs shadow-lg"
      style={{ background: theme.tooltipBg, borderColor: theme.tooltipBorder }}
    >
      {label && <p className="mb-1 font-semibold text-slate-700 dark:text-slate-200">{label}</p>}
      {payload.map((entry) => (
        <p key={entry.name} className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
          <span className="size-2 rounded-full" style={{ background: entry.color }} />
          {entry.name}:{' '}
          <span className="font-semibold text-slate-800 dark:text-slate-100">
            {money ? formatINR(entry.value) : entry.value.toLocaleString('en-IN')}
          </span>
        </p>
      ))}
    </div>
  )
}

export function RevenueExpenseChart({
  data,
  height = 300,
}: {
  data: { label: string; revenue: number; expenses: number }[]
  height?: number
}) {
  const { t } = useTranslation()
  const theme = useChartTheme()
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }} barGap={4}>
        <CartesianGrid strokeDasharray="3 3" stroke={theme.grid} vertical={false} />
        <XAxis dataKey="label" tick={{ ...axisStyle, fill: theme.text }} axisLine={false} tickLine={false} />
        <YAxis
          tick={{ ...axisStyle, fill: theme.text }}
          axisLine={false}
          tickLine={false}
          tickFormatter={(value) => formatINR(Number(value), { compact: true })}
        />
        <Tooltip content={<ChartTooltip />} cursor={{ fill: theme.dark ? '#1e293b55' : '#f1f5f9' }} />
        <Legend wrapperStyle={{ fontSize: 11, color: theme.text }} />
        <Bar dataKey="revenue" name={t('reports.revenue')} fill="#6366f1" radius={[4, 4, 0, 0]} maxBarSize={28} />
        <Bar dataKey="expenses" name={t('reports.expenses')} fill="#f43f5e" radius={[4, 4, 0, 0]} maxBarSize={28} />
      </BarChart>
    </ResponsiveContainer>
  )
}

export function ProfitTrendChart({
  data,
  height = 280,
}: {
  data: { label: string; profit: number }[]
  height?: number
}) {
  const { t } = useTranslation()
  const theme = useChartTheme()
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={theme.grid} vertical={false} />
        <XAxis dataKey="label" tick={{ ...axisStyle, fill: theme.text }} axisLine={false} tickLine={false} />
        <YAxis
          tick={{ ...axisStyle, fill: theme.text }}
          axisLine={false}
          tickLine={false}
          tickFormatter={(value) => formatINR(Number(value), { compact: true })}
        />
        <Tooltip content={<ChartTooltip />} />
        <Line
          type="monotone"
          dataKey="profit"
          name={t('reports.profit')}
          stroke="#10b981"
          strokeWidth={2.5}
          dot={{ r: 3, fill: '#10b981', strokeWidth: 0 }}
          activeDot={{ r: 5 }}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}

export function PaymentMixChart({
  data,
  height = 240,
}: {
  data: { name: string; value: number; color?: string }[]
  height?: number
}) {
  const theme = useChartTheme()
  return (
    <ResponsiveContainer width="100%" height={height}>
      <PieChart>
        <Pie
          data={data}
          dataKey="value"
          nameKey="name"
          cx="50%"
          cy="45%"
          innerRadius={52}
          outerRadius={78}
          paddingAngle={2}
          strokeWidth={0}
        >
          {data.map((entry, index) => (
            <Cell key={entry.name} fill={entry.color ?? CHART_COLORS[index % CHART_COLORS.length]} />
          ))}
        </Pie>
        <Tooltip
          content={({ active, payload }) =>
            active && payload?.length ? (
              <div
                className="rounded-lg border px-3 py-2 text-xs shadow-lg"
                style={{ background: theme.tooltipBg, borderColor: theme.tooltipBorder }}
              >
                <p className="font-semibold text-slate-700 dark:text-slate-200">
                  {payload[0].name}: {formatINR(Number(payload[0].value))}
                </p>
              </div>
            ) : null
          }
        />
        <Legend
          iconType="circle"
          iconSize={7}
          wrapperStyle={{ fontSize: 10, color: theme.text }}
        />
      </PieChart>
    </ResponsiveContainer>
  )
}

export function ExpenseBreakdownChart({
  data,
  height = 260,
}: {
  data: { name: string; value: number }[]
  height?: number
}) {
  const theme = useChartTheme()
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={theme.grid} horizontal={false} />
        <XAxis
          type="number"
          tick={{ ...axisStyle, fill: theme.text }}
          axisLine={false}
          tickLine={false}
          tickFormatter={(value) => formatINR(Number(value), { compact: true })}
        />
        <YAxis
          type="category"
          dataKey="name"
          width={100}
          tick={{ ...axisStyle, fill: theme.text }}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip content={<ChartTooltip />} cursor={{ fill: theme.dark ? '#1e293b55' : '#f1f5f9' }} />
        <Bar dataKey="value" name="Expenses" radius={[0, 4, 4, 0]} maxBarSize={18}>
          {data.map((entry, index) => (
            <Cell key={entry.name} fill={CHART_COLORS[index % CHART_COLORS.length]} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}
