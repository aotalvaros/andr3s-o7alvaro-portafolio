// Datos del sitio usados por SEO (metadata, sitemap, robots, JSON-LD, imagen OG).
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://andr3s-o7alvaro-portafolio.vercel.app";

export const SITE = {
  name: "Andrés Otalvaro",
  jobTitle: "Ingeniero de Software | Desarrollador Frontend",
  description:
    "Portafolio de Andrés Otalvaro, Ingeniero de Software y Desarrollador Frontend con más de 5 años de experiencia en React, Next.js y TypeScript.",
  github: "https://github.com/aotalvaros",
  linkedin: "https://www.linkedin.com/in/andres-otalvaro-sanchez-31274b214/",
} as const;

// Rutas públicas indexables del laboratorio (usadas por el sitemap).
export const LAB_ROUTES = ["/lab/weather", "/lab/pokemon", "/lab/asteroids", "/lab/mars-rover"] as const;
