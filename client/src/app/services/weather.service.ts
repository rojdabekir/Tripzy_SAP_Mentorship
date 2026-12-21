import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ForecastDay } from '../models/forecast';

interface OpenMeteoResponse {
  daily: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_sum: number[];
    wind_speed_10m_max: number[];
  };
}

export const FORECAST_DAYS = 15;

@Injectable({ providedIn: 'root' })
export class WeatherService {
  private readonly http = inject(HttpClient);

  async getForecast(lat: number, lng: number): Promise<ForecastDay[]> {
    const data = await firstValueFrom(
      this.http.get<OpenMeteoResponse>('https://api.open-meteo.com/v1/forecast', {
        params: {
          latitude: lat,
          longitude: lng,
          daily:
            'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max',
          timezone: 'auto', // датите са по местното време на дестинацията
          forecast_days: FORECAST_DAYS,
        },
      }),
    );

    return data.daily.time.map((date, i) => ({
      date,
      code: data.daily.weather_code[i],
      max: Math.round(data.daily.temperature_2m_max[i]),
      min: Math.round(data.daily.temperature_2m_min[i]),
      precipitation: data.daily.precipitation_sum[i],
      wind: Math.round(data.daily.wind_speed_10m_max[i]),
    }));
  }
}
