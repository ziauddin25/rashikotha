export type ZodiacSignName =
  | "Aries"
  | "Taurus"
  | "Gemini"
  | "Cancer"
  | "Leo"
  | "Virgo"
  | "Libra"
  | "Scorpio"
  | "Sagittarius"
  | "Capricorn"
  | "Aquarius"
  | "Pisces";

export type SkyPlanetName =
  | "Sun"
  | "Moon"
  | "Mercury"
  | "Venus"
  | "Mars"
  | "Jupiter"
  | "Saturn"
  | "Rahu"
  | "Ketu";

export interface PlanetPosition {
  tropicalLongitude: number;
  siderealLongitude: number;
  sign: ZodiacSignName;
  degreeInSign: number;
  retrograde: boolean;
}

export interface LunarMansion {
  index: number;
  name: string;
  pada: number;
}

export interface TithiInfo {
  index: number;
  name: string;
  paksha: "Shukla" | "Krishna";
  elongation: number;
}

export interface BengaliDate {
  year: number;
  month: string;
  day: number;
}

export interface SkyFacts {
  date: string;
  ayanamsa: number;
  planets: Record<SkyPlanetName, PlanetPosition>;
  moonSign: ZodiacSignName;
  tithi: TithiInfo;
  nakshatra: LunarMansion;
  moonPhase: {
    angle: number;
    illumination: number;
    name: string;
  };
  houses: Record<ZodiacSignName, number>;
  panjika: {
    weekday: string;
    bengaliDate: BengaliDate;
    sunrise: string | null;
    sunset: string | null;
    rahuKal: { start: string; end: string } | null;
  };
}
