'use client'

import { useState } from 'react'
import { MarsGallery } from './MarsGallery'
import { CustomSearch } from '@/components/ui/CustomSearch'
import { useDebounce } from '@/hooks/useDebounce'
import { rovers, type Rover } from '@/constants/nasa/rovers'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

const SEARCH_DEBOUNCE_MS = 400

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

export function RoverFilters() {
  const [rover, setRover] = useState<Rover>('perseverance')
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search.trim(), SEARCH_DEBOUNCE_MS)

  return (
    <section className="space-y-8">
      <div className="flex flex-col md:flex-row items-center justify-center gap-4">
        <Select value={rover} onValueChange={(value) => setRover(value as Rover)}>
          <SelectTrigger className="w-44" aria-label="Rover">
            <SelectValue placeholder="Rover" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {rovers.map((r) => (
                <SelectItem key={r} value={r}>{capitalize(r)}</SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>

        <div className="w-full md:flex-1 md:max-w-xl">
          <CustomSearch
            onSearch={setSearch}
            placeholder="Busca en inglés: crater, selfie, sunset..."
            textExample={['crater', 'selfie', 'sunset']}
            classNameContainer="mx-0"
          />
        </div>
      </div>

      {/* El key reinicia la página al cambiar de rover o de búsqueda */}
      <MarsGallery key={`${rover}-${debouncedSearch}`} rover={rover} search={debouncedSearch} />
    </section>
  )
}
