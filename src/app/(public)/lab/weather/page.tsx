import { MaintenanceGate } from "@/components/maintenance/MaintenanceGate";
import { WeatherContent } from "@/components/weather/components/WeatherContent";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Weather Dashboard",
  description: "Clima actual, pronóstico por horas y calidad del aire de cualquier ciudad con la API de OpenWeather.",
  path: "/lab/weather",
});

export default function WeatherPage() {
  return (
    <MaintenanceGate moduleName="Weather">
      <main className="pt-20">
        <WeatherContent />
      </main>
    </MaintenanceGate>
  );
}
