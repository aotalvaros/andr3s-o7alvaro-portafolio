'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import Image from 'next/image'
import { Skeleton } from '@/components/ui/skeleton'
import Modal from '@/components/ui/Modal'
import { CustomPagination } from '@/components/layout/pagination/CustomPagination.components'
import { MARS_MAX_PAGE, MARS_PAGE_SIZE, type Rover } from '@/constants/nasa/rovers'
import type { MarsImage } from '@/services/nasa/models/marsImages.interface'
import { useMarsImages } from '../hooks/useMarsImages'
import { MarsImageDetail } from './MarsImageDetail'

interface MarsGalleryProps {
  rover: Rover
  search?: string
}

export function MarsGallery({ rover, search }: Readonly<MarsGalleryProps>) {
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<MarsImage | null>(null)
  const { data, isLoading, isError } = useMarsImages({ rover, page, search })

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-[300px] w-full rounded-lg" />
        ))}
      </div>
    )
  }

  if (isError) {
    return <p className="text-red-500 text-center">Error cargando imágenes 🛠️</p>
  }

  if (!data || data.items.length === 0) {
    return <p className="text-center text-muted-foreground">No hay imágenes para esta búsqueda 🚫</p>
  }

  const totalPages = Math.min(Math.ceil(data.total / MARS_PAGE_SIZE), MARS_MAX_PAGE)

  return (
    <>
      <p className="text-center text-sm text-muted-foreground">
        {data.total} imágenes · página {page} de {totalPages}
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 mt-6">
        {data.items.map((item) => (
          <motion.button
            key={item.id}
            type="button"
            onClick={() => setSelected(item)}
            whileHover={{ scale: 1.05 }}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="bg-background border rounded-xl shadow-md dark:shadow-white/10 overflow-hidden text-left cursor-pointer"
          >
            <div className="relative w-full h-64">
              <Image
                src={item.thumbnail}
                alt={item.title}
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 768px) 50vw, 33vw"
                className="object-cover"
                loading="lazy"
              />
            </div>
            <div className="p-4">
              <h3 className="font-bold text-lg text-primary mb-1 line-clamp-2">{item.title}</h3>
              <p className="text-sm text-muted-foreground">📅 {item.date}</p>
            </div>
          </motion.button>
        ))}
      </div>

      {totalPages > 1 && (
        <CustomPagination currentPage={page} totalPages={totalPages} onPageChangeNext={setPage} />
      )}

      <Modal open={selected !== null} onClose={() => setSelected(null)}>
        {selected && <MarsImageDetail image={selected} />}
      </Modal>
    </>
  )
}
