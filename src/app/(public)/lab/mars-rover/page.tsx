import { RoverFilters } from "@/components/nasa/mars-rover/RoverFilters";
import { MaintenanceGate } from "@/components/maintenance/MaintenanceGate";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Imágenes desde Marte",
  description: "Galería de imágenes de los rovers de la NASA en Marte (Perseverance, Curiosity, Opportunity y Spirit) desde el archivo de JPL.",
  path: "/lab/mars-rover",
});

export default function MarsRoverPage() {
  return (
    <MaintenanceGate moduleName="Mars Rover" blockOnError>
      <main className="py-24 px-4">
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">
            📸 Imágenes desde Marte
          </h1>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            Explora las imágenes de los rovers de la NASA en Marte, desde el archivo científico de JPL.
            Elige un rover y busca lo que quieras ver del planeta rojo.
          </p>
        </div>

        <RoverFilters />
      </main>
    </MaintenanceGate>
  )
}
