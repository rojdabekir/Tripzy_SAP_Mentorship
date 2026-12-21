export interface ForecastDay {
  date: string; // YYYY-MM-DD, по часовата зона на дестинацията
  code: number; // WMO код на времето
  max: number;
  min: number;
  precipitation: number; // mm за дълж
  wind: number; // km/h
}

// WMO кодовете от Open-Meteo, превърнати в текст и Bootstrap икона
export function describeWeather(code: number): { label: string; icon: string } {
  if (code === 0) return { label: 'Clear sky', icon: 'bi-sun' };
  if (code === 1) return { label: 'Mainly clear', icon: 'bi-sun' };
  if (code === 2) return { label: 'Partly cloudy', icon: 'bi-cloud-sun' };
  if (code === 3) return { label: 'Overcast', icon: 'bi-cloud' };
  if (code === 45 || code === 48) return { label: 'Fog', icon: 'bi-cloud-fog' };
  if (code >= 51 && code <= 57) return { label: 'Drizzle', icon: 'bi-cloud-drizzle' };
  if (code >= 61 && code <= 67) return { label: 'Rain', icon: 'bi-cloud-rain' };
  if (code >= 71 && code <= 77) return { label: 'Snow', icon: 'bi-cloud-snow' };
  if (code >= 80 && code <= 82) return { label: 'Rain showers', icon: 'bi-cloud-rain-heavy' };
  if (code === 85 || code === 86) return { label: 'Snow showers', icon: 'bi-cloud-snow' };
  if (code >= 95) return { label: 'Thunderstorm', icon: 'bi-cloud-lightning-rain' };
  return { label: 'Unknown', icon: 'bi-cloud' };
}
