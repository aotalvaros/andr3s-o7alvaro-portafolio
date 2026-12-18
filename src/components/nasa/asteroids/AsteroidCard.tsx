'use client'

import { motion } from 'framer-motion'
import type { Asteroid } from '@/services/nasa/models/asteroids.interface'
import { formatDayChip, formatDecimal, formatInteger, formatMeters, proximityPercent, sizeComparison } from './utils/asteroidUtils'

interface AsteroidCardProps {
  asteroid: Asteroid
  maxLunar: number
  onClick: () => void
}

export function AsteroidCard({ asteroid, maxLunar, onClick }: Readonly<AsteroidCardProps>) {
  const proximity = proximityPercent(asteroid.missLunar, maxLunar)

  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileHover={{ scale: 1.03 }}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={`p-5 rounded-xl border bg-background text-foreground text-left shadow-md dark:shadow-white/10 cursor-pointer ${asteroid.hazardous ? 'border-red-500/60' : 'border-border'}`}
    >
      <div className="flex items-start justify-between gap-2 mb-3">
        <h3 className="text-lg font-bold text-primary">{asteroid.name}</h3>
        <span
          className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${asteroid.hazardous ? 'bg-red-500/15 text-red-500' : 'bg-green-500/15 text-green-600 dark:text-green-400'}`}
        >
          {asteroid.hazardous ? '⚠️ Peligroso' : '✓ Seguro'}
        </span>
      </div>

      <ul className="space-y-1.5 text-sm text-muted-foreground">
        <li>📏 {formatMeters(asteroid.diameterMinM, asteroid.diameterMaxM)} ≈ {sizeComparison(asteroid.diameterMaxM)}</li>
        <li>🌙 {formatDecimal(asteroid.missLunar)} distancias lunares</li>
        <li>
          <div
            className="h-1.5 w-full rounded-full bg-muted overflow-hidden"
            role="meter"
            aria-label="Cercanía a la Tierra"
            aria-valuenow={proximity}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div className={`h-full rounded-full ${asteroid.hazardous ? 'bg-red-500' : 'bg-primary'}`} style={{ width: `${proximity}%` }} />
          </div>
        </li>
        <li>🚀 {formatInteger(asteroid.velocityKmh)} km/h</li>
        <li>🕒 {formatDayChip(asteroid.date)}{asteroid.time && ` · ${asteroid.time} UTC`}</li>
      </ul>
    </motion.button>
  )
}
