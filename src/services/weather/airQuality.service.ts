import { AirQuality } from "@/types/weather.interface"
import { WEATHER_CONFIG } from "./constants/weatherConfig"

export async function getAirQuality(lat: number, lon: number): Promise<AirQuality> {
  const response = await fetch(`${WEATHER_CONFIG.API_URL}/air_pollution?lat=${lat}&lon=${lon}`)

  if (!response.ok) {
    throw new Error("Failed to fetch air quality data")
  }

  const data = await response.json()
  return {
    aqi: data.list[0].main.aqi,
    components: data.list[0].components,
  }
}
