import { MaintenanceGate } from "@/components/maintenance/MaintenanceGate";
import { WeatherContent } from "@/components/weather/components/WeatherContent";

export default function WeatherPage() {
  return (
    <MaintenanceGate moduleName="Weather">
      <main className="pt-20">
        <WeatherContent />
      </main>
    </MaintenanceGate>
  );
}
