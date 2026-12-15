import { RoverFilters } from "@/components/nasa/mars-rover/RoverFilters";
import { MaintenanceGate } from "@/components/maintenance/MaintenanceGate";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Imágenes desde Marte",
  description: "Galería de fotografías tomadas por los rovers de la NASA en Marte, filtrables por rover y cámara.",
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
            Explora las fotografías tomadas por los rovers de la NASA en la superficie de Marte.
            Elige el rover y la cámara para ver imágenes reales del planeta rojo.
          </p>
        </div>

        <RoverFilters />
      </main>
    </MaintenanceGate>
  )
}
