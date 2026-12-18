import type { Asteroid } from '@/services/nasa/models/asteroids.interface'
import { formatDecimal, formatInteger, weekStats } from './utils/asteroidUtils'

export function AsteroidStats({ items }: Readonly<{ items: Asteroid[] }>) {
  const stats = weekStats(items)

  const cards = [
    { value: formatInteger(stats.total), label: 'Esta semana', color: 'text-primary' },
    { value: `⚠️ ${stats.hazardous}`, label: 'Potencialmente peligrosos', color: 'text-red-500' },
    { value: stats.closestLunar === null ? '—' : `${formatDecimal(stats.closestLunar)} LD`, label: 'El más cercano (distancias lunares)', color: 'text-secondary' },
    { value: stats.biggestM === null ? '—' : `${formatInteger(stats.biggestM)} m`, label: 'El más grande', color: 'text-accent' },
  ]

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4" data-testid="asteroid-stats">
      {cards.map((card) => (
        <div key={card.label} className="p-5 rounded-xl border border-border bg-card text-center">
          <div className={`text-2xl md:text-3xl font-bold ${card.color}`}>{card.value}</div>
          <div className="text-xs md:text-sm text-muted-foreground mt-1">{card.label}</div>
        </div>
      ))}
    </div>
  )
}
