import type { Metadata } from "next";
import './globals.css'
import { Inter } from 'next/font/google'
import { Providers } from './providers'
import { SocketProvider } from '@/context/SocketContext'
import { ToastMessage } from '@/components/ui/ToastMessageComponent'
import { Toaster } from 'sonner'
import { ThemeProvider } from '@/providers/theme-provider'
import { Analytics } from "@vercel/analytics/next"
import { SITE, SITE_URL } from '@/constants/site.constants'

const inter = Inter({ subsets: ["latin"], display: "swap" })

export const metadata: Metadata= {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE.name} | Desarrollador Frontend`,
    template: `%s | ${SITE.name}`,
  },
  description: SITE.description,
  authors: [{ name: SITE.name, url: SITE_URL }],
  creator: SITE.name,
  icons: {
    icon: "/favicon.png",
  },
  // La imagen OG la genera app/opengraph-image.tsx (Next la agrega automáticamente).
  openGraph: {
    type: 'website',
    locale: 'es_CO',
    url: '/',
    siteName: SITE.name,
    title: `${SITE.name} | Desarrollador Frontend`,
    description: SITE.description,
  },
  twitter: {
    card: 'summary_large_image',
    title: `${SITE.name} | Desarrollador Frontend`,
    description: SITE.description,
  },
  robots: {
    index: true,
    follow: true,
  },
  keywords: [
    'Andres',
    'Andres Dev',
    'Andrés otalvaro sanchez',
    'Portafolio',
    'Desarrollador Frontend',
    'React',
    'Frontend'
  ]
}

export default function RootLayout({ children }: { readonly children: React.ReactNode }) {
  return (
    <html lang="es">
    <body className={`${inter.className} grid min-h-dvh grid-rows-[auto_1fr_auto] bg-muted`}>
      <ThemeProvider>
        <Providers>
            <SocketProvider>
               <Toaster
                  expand={false}
                  richColors
                  visibleToasts={1}
                  duration={4000}
                  position="top-right"
                />
              <ToastMessage />
              {children}
            </SocketProvider>
        </Providers>
      </ThemeProvider>
      <Analytics />
    </body>
  </html>
  )
}
