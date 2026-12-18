'use client'

import Image from 'next/image'
import { Skeleton } from '@/components/ui/skeleton'
import { useAsteroidDetail } from '../hooks/useAsteroidDetail'
import { formatDate, formatDecimal, formatInteger, formatMeters, sizeComparison } from './utils/asteroidUtils'

export function AsteroidDetailView({ id }: Readonly<{ id: string }>) {
  const { data, isLoading, isError } = useAsteroidDetail(id)

  if (isLoading) {
    return (
      <div className="space-y-3" data-testid="asteroid-detail-loading">
        <Skeleton className="h-48 w-full rounded-lg" />
        <Skeleton className="h-6 w-1/2" />
        <Skeleton className="h-4 w-3/4" />
      </div>
    )
  }

  if (isError || !data) {
    return <p className="text-red-500 text-center">No se pudo cargar el detalle del asteroide 🛠️</p>
  }

  const rows = [
    ['Tamaño', `${formatMeters(data.diameterMinM, data.diameterMaxM)} ≈ ${sizeComparison(data.diameterMaxM)}`],
    ['Clase de órbita', data.orbitClass ? `${data.orbitClass}${data.orbitDescription ? ` · ${data.orbitDescription}` : ''}` : '—'],
    ['Período orbital', data.orbitalPeriodDays === null ? '—' : `${formatInteger(data.orbitalPeriodDays)} días`],
    ['Magnitud absoluta', data.absoluteMagnitude === null ? '—' : String(data.absoluteMagnitude)],
    ['Observado', data.firstObservation && data.lastObservation ? `${formatDate(data.firstObservation)} → ${formatDate(data.lastObservation)}` : '—'],
  ]

  return (
    <article className="flex flex-col gap-4">
      <Image
        src="/assets/NASA/asteroideGif.gif"
        alt={data.name}
        width={500}
        height={500}
        unoptimized
        className="rounded-lg shadow-lg m-auto max-h-56 w-auto object-contain"
        style={{ maskImage: 'linear-gradient(white 60%, transparent)' }}
      />

      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xl font-bold text-primary">{data.name}</h3>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${data.hazardous ? 'bg-red-500/15 text-red-500' : 'bg-green-500/15 text-green-600 dark:text-green-400'}`}>
          {data.hazardous ? '⚠️ Potencialmente peligroso' : '✓ Seguro'}
        </span>
      </div>

      <dl className="grid grid-cols-1 sm:grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="font-medium">{value}</dd>
          </div>
        ))}
      </dl>

      <section>
        <h4 className="font-semibold mb-2">Próximos acercamientos a la Tierra</h4>
        {data.nextApproaches.length === 0 ? (
          <p className="text-sm text-muted-foreground">No hay acercamientos futuros registrados.</p>
        ) : (
          <ul className="space-y-1 text-sm">
            {data.nextApproaches.map((approach) => (
              <li key={approach.date}>
                📅 {formatDate(approach.date)} · 🌙 {formatDecimal(approach.missLunar)} LD · 🚀 {formatInteger(approach.velocityKmh)} km/h
              </li>
            ))}
          </ul>
        )}
      </section>

      <a href={data.jplUrl} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-primary hover:underline">
        Ver órbita en NASA JPL ↗
      </a>
    </article>
  )
}
