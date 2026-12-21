import { DatePipe, DecimalPipe } from '@angular/common';
import {
  afterRenderEffect,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { describeWeather, ForecastDay } from '../../models/forecast';
import { Trip } from '../../models/trip';
import { WeatherService } from '../../services/weather.service';

function addDays(iso: string, amount: number): string {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

@Component({
  imports: [DatePipe, DecimalPipe],
  selector: 'app-forecast',
  templateUrl: './forecast.html',
})
export class Forecast {
  readonly trip = input.required<Trip>();

  private readonly weather = inject(WeatherService);
  private readonly strip = viewChild<ElementRef<HTMLElement>>('strip');

  private readonly allDays = signal<ForecastDay[]>([]);
  readonly loading = signal(true);
  readonly error = signal(false);
  readonly overflowing = signal(false);

  private requestId = 0;

  readonly describe = describeWeather;

  // Кои дни да покажем, според това къде е пътуването спрямо прозореца на прогнозата
  readonly view = computed(() => {
    const all = this.allDays();
    if (all.length === 0) {
      return null;
    }

    const { startDate, endDate } = this.trip();
    const firstDay = all[0].date;
    const lastDay = all[all.length - 1].date;

    if (endDate < firstDay) {
      return { mode: 'past', days: [], truncated: false, availableFrom: '' };
    }

    if (startDate > lastDay) {
      return {
        mode: 'far',
        days: all,
        truncated: false,
        // Прогнозата стига до днес + 14, така че пътуването "влиза" 14 дни преди началото
        availableFrom: addDays(startDate, -(all.length - 1)),
      };
    }

    return {
      mode: 'trip',
      days: all.filter((day) => day.date >= startDate && day.date <= endDate),
      truncated: endDate > lastDay,
      availableFrom: '',
    };
  });

  constructor() {
    effect(() => {
      const { lat, lng } = this.trip();
      untracked(() => this.load(lat, lng));
    });

    afterRenderEffect((onCleanup) => {
      const element = this.strip()?.nativeElement;
      this.view(); // зависимост: при нов списък от дни проверяваме пак

      if (!element) {
        return;
      }

      const update = () => this.overflowing.set(element.scrollWidth > element.clientWidth + 1);
      update();

      // При смяна на размера на екрана/прозореца
      const observer = new ResizeObserver(update);
      observer.observe(element);
      onCleanup(() => observer.disconnect());
    });
  }

  private async load(lat: number | null, lng: number | null) {
    const id = ++this.requestId;

    if (lat == null || lng == null) {
      this.loading.set(false);
      this.error.set(true);
      return;
    }

    this.loading.set(true);
    this.error.set(false);

    try {
      const days = await this.weather.getForecast(lat, lng);
      if (id === this.requestId) {
        this.allDays.set(days);
      }
    } catch (err) {
      console.error('Failed to load forecast', err);
      if (id === this.requestId) {
        this.error.set(true);
      }
    } finally {
      if (id === this.requestId) {
        this.loading.set(false);
      }
    }
  }

  scroll(direction: 1 | -1) {
    this.strip()?.nativeElement.scrollBy({ left: direction * 320, behavior: 'smooth' });
  }
}
