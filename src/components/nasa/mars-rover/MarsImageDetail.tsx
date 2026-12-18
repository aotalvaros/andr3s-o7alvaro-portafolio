import Image from 'next/image'
import type { MarsImage } from '@/services/nasa/models/marsImages.interface'

export function MarsImageDetail({ image }: Readonly<{ image: MarsImage }>) {
  return (
    <article className="space-y-4">
      <div className="relative w-full aspect-4/3 rounded-xl overflow-hidden">
        <Image src={image.image} alt={image.title} fill sizes="(max-width: 768px) 90vw, 820px" className="object-contain" />
      </div>
      <div>
        <h2 className="font-bold text-xl text-primary">{image.title}</h2>
        <p className="text-sm text-muted-foreground">📅 {image.date} · {image.id}</p>
      </div>
      {image.description && <p className="text-sm leading-relaxed whitespace-pre-line">{image.description}</p>}
      <a
        href={`https://images.nasa.gov/details/${encodeURIComponent(image.id)}`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-block text-sm font-medium text-primary hover:underline"
      >
        Ver en NASA Image Library ↗
      </a>
    </article>
  )
}
