import type { Metadata } from 'next'
import { ContactForm } from '@/components/contact/ContactForm'
import { About } from '@/components/sections/about'
import { Hero } from '@/components/sections/hero'
import { Skills } from '@/components/sections/skills'
import { ScrollProgress } from '@/components/ui/ScrollProgress'
import { SITE, SITE_URL } from '@/constants/site.constants'

export const metadata: Metadata = {
  alternates: { canonical: '/' },
}

// Datos estructurados (schema.org) para que los buscadores identifiquen a la persona.
const personJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: SITE.name,
  jobTitle: SITE.jobTitle,
  description: SITE.description,
  url: SITE_URL,
  sameAs: [SITE.github, SITE.linkedin],
}

export default function Home() {
  return (
    <main className="overflow-y-auto h-full snap-y snap-mandatory scroll-smooth py">
      <script
        type="application/ld+json"
        // Se escapa "<" para que el JSON no pueda cerrar la etiqueta <script>.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd).replace(/</g, String.raw`\u003c`) }}
      />
      <ScrollProgress />
      <Hero />
      <About/>
      <Skills/>
      <ContactForm/>
    </main>
  )
}
