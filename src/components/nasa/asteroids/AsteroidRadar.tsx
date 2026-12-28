'use client'

import { useMemo, useState, useSyncExternalStore } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import Modal from '@/components/ui/Modal'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { addDays, toLocalIsoDate } from '@/utils/isoDate'
import { useAsteroidFeed } from '../hooks/useAsteroidFeed'
import { AsteroidCard } from './AsteroidCard'
import { AsteroidStats } from './AsteroidStats'
import { AsteroidDetailView } from './AsteroidDetailView'
import { filterAndSort, formatDate, formatDayChip, SORT_OPTIONS, type AsteroidSort } from './utils/asteroidUtils'

const noopSubscribe = () => () => {}

// La fecha se lee solo en el navegador: en el HTML del servidor sería la del build.
function useToday() {
  return useSyncExternalStore(noopSubscribe, () => toLocalIsoDate(new Date()), () => null)
}

export function AsteroidRadar() {
  const today = useToday()
  const [weekOffset, setWeekOffset] = useState(0)
  const [day, setDay] = useState<string | null>(null)
  const [hazardousOnly, setHazardousOnly] = useState(false)
  const [sort, setSort] = useState<AsteroidSort>('distance')
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const start = today === null ? null : addDays(today, weekOffset * 7)
  const days = start === null ? [] : Array.from({ length: 7 }, (_, i) => addDays(start, i))
  const { data, isLoading, isError } = useAsteroidFeed(start)

  const allItems = useMemo(() => data?.items ?? [], [data])
  const items = useMemo(() => filterAndSort(allItems, { day, hazardousOnly, sort }), [allItems, day, hazardousOnly, sort])
  const maxLunar = Math.max(0, ...items.map((a) => a.missLunar))

  const changeWeek = (delta: number) => {
    setWeekOffset((offset) => offset + delta)
    setDay(null)
  }

  const chipClass = (active: boolean) =>
    `px-3 py-1.5 rounded-full border text-sm transition-colors cursor-pointer ${active ? 'bg-primary text-primary-foreground border-primary' : 'border-border hover:bg-muted'}`

  return (
    <section className="py-24 px-4 max-w-6xl mx-auto space-y-8">
      <header className="text-center space-y-4">
        <h1 className="text-4xl md:text-5xl font-bold">☄️ Asteroides cercanos a la Tierra</h1>
        <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
          Los asteroides que pasan cerca de la Tierra cada semana, con datos reales de la NASA.
        </p>
        <div className="flex items-center justify-center gap-3">
          <button type="button" onClick={() => changeWeek(-1)} aria-label="Semana anterior" className="p-2 rounded-full border border-border hover:bg-muted cursor-pointer">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="font-semibold min-w-56" data-testid="week-range">
            {start === null ? '…' : `${formatDate(start)} – ${formatDate(addDays(start, 6))}`}
          </span>
          <button type="button" onClick={() => changeWeek(1)} aria-label="Semana siguiente" className="p-2 rounded-full border border-border hover:bg-muted cursor-pointer">
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
        {weekOffset !== 0 && (
          <button type="button" onClick={() => changeWeek(-weekOffset)} className="text-sm text-primary hover:underline cursor-pointer">
            Volver a esta semana
          </button>
        )}
      </header>

      {isError && <p className="text-red-500 text-center">Error cargando asteroides 🛠️</p>}

      {!isError && (isLoading || !data) && (
        <div className="space-y-6" data-testid="asteroids-loading">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-56 rounded-xl" />)}
          </div>
        </div>
      )}

      {!isError && data && (
        <>
          <AsteroidStats items={allItems} />

          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap justify-center gap-2" role="group" aria-label="Filtrar por día">
              <button type="button" aria-pressed={day === null} onClick={() => setDay(null)} className={chipClass(day === null)}>
                Todos · {allItems.length}
              </button>
              {days.map((d) => (
                <button key={d} type="button" aria-pressed={day === d} onClick={() => setDay(d)} className={chipClass(day === d)}>
                  {formatDayChip(d)} · {allItems.filter((a) => a.date === d).length}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-6">
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <Switch checked={hazardousOnly} onCheckedChange={setHazardousOnly} aria-label="Solo peligrosos" />
                Solo peligrosos
              </label>
              <Select value={sort} onValueChange={(value) => setSort(value as AsteroidSort)}>
                <SelectTrigger className="w-44" aria-label="Ordenar">
                  <SelectValue placeholder="Ordenar" />
                </SelectTrigger>
                <SelectContent>
                  {SORT_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {items.length === 0 ? (
            <p className="text-center text-muted-foreground py-10">No hay asteroides con estos filtros 🔭</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {items.map((asteroid) => (
                <AsteroidCard key={asteroid.id} asteroid={asteroid} maxLunar={maxLunar} onClick={() => setSelectedId(asteroid.id)} />
              ))}
            </div>
          )}
        </>
      )}

      <Modal open={selectedId !== null} onClose={() => setSelectedId(null)}>
        {selectedId && <AsteroidDetailView id={selectedId} />}
      </Modal>
    </section>
  )
}
