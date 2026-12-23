import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { TripMap } from '../../../components/trip-map/trip-map';
import { ActivityStore } from '../../../services/activity-store';
import { MapPoints } from '../../../services/map-points';
import { ReservationStore } from '../../../services/reservation-store';
import { TripStore } from '../../../services/trip-store';

// Всички дати от началото до края на пътуването
function listDays(start: string, end: string): string[] {
  const days: string[] = [];
  const current = new Date(`${start}T00:00:00Z`);
  const last = new Date(`${end}T00:00:00Z`);

  while (current <= last && days.length < 90) {
    days.push(current.toISOString().slice(0, 10));
    current.setUTCDate(current.getUTCDate() + 1);
  }
  return days;
}

@Component({
  imports: [DatePipe, TripMap],
  selector: 'app-map-page',
  templateUrl: './map-page.html',
})
export class MapPage {
  readonly tripId = input.required<string>();

  private readonly tripStore = inject(TripStore);
  private readonly activities = inject(ActivityStore);
  private readonly reservations = inject(ReservationStore);
  private readonly mapPoints = inject(MapPoints);

  readonly selectedDay = signal<string | null>(null); // null = всички дни
  readonly selectedId = signal<string | null>(null);
  readonly unlocated = this.mapPoints.unlocated;

  private readonly trip = computed(() =>
    this.tripStore.trips().find((trip) => trip.id === Number(this.tripId())),
  );

  readonly days = computed(() => {
    const trip = this.trip();
    return trip ? listDays(trip.startDate, trip.endDate) : [];
  });

  readonly points = computed(() => {
    const day = this.selectedDay();
    const all = this.mapPoints.all();
    return day ? all.filter((point) => point.date === day) : all;
  });

  readonly center = computed<[number, number] | null>(() => {
    const trip = this.trip();
    return trip && trip.lat != null && trip.lng != null ? [trip.lat, trip.lng] : null;
  });

  constructor() {
    // Ако страницата е отворена директно, store-овете още не са заредени
    effect(() => {
      const id = Number(this.tripId());
      if (Number.isInteger(id)) {
        untracked(() => {
          this.activities.load(id);
          this.reservations.load(id);
        });
      }
    });
  }

  selectDay(day: string | null) {
    this.selectedDay.set(day);
    this.selectedId.set(null);
  }

  select(id: string) {
    this.selectedId.set(id);
  }
}
