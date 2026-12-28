export interface Asteroid {
  id: string;
  name: string;
  /** AAAA-MM-DD */
  date: string;
  /** HH:mm (UTC) o "" si la NASA no la envía */
  time: string;
  diameterMinM: number;
  diameterMaxM: number;
  missKm: number;
  missLunar: number;
  velocityKmh: number;
  hazardous: boolean;
}

export interface AsteroidFeed {
  start: string;
  end: string;
  items: Asteroid[];
}

export interface AsteroidApproach {
  date: string;
  missLunar: number;
  velocityKmh: number;
}

export interface AsteroidDetail {
  id: string;
  name: string;
  hazardous: boolean;
  diameterMinM: number;
  diameterMaxM: number;
  absoluteMagnitude: number | null;
  orbitClass: string;
  orbitDescription: string;
  orbitalPeriodDays: number | null;
  firstObservation: string;
  lastObservation: string;
  nextApproaches: AsteroidApproach[];
  jplUrl: string;
}
