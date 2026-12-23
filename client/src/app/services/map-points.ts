import { Injectable, computed, inject } from '@angular/core';
import { ACTIVITY_CATEGORIES } from '../models/activity';
import { MapPoint } from '../models/map-point';
import { RESERVATION_CATEGORIES } from '../models/reservation';
import { ActivityStore } from './activity-store';
import { ReservationStore } from './reservation-store';

const sortKey = (point: MapPoint) => `${point.date}T${point.time ?? '00:00'}`;

@Injectable({ providedIn: 'root' })
export class MapPoints {
  private readonly activities = inject(ActivityStore).activities;
  private readonly reservations = inject(ReservationStore).reservations;

  // Само записите с намерени координати
  readonly all = computed<MapPoint[]>(() => {
    const points: MapPoint[] = [];

    for (const activity of this.activities()) {
      if (activity.lat != null && activity.lng != null) {
        points.push({
          id: `activity-${activity.id}`,
          kind: 'activity',
          title: activity.title,
          label: ACTIVITY_CATEGORIES[activity.category].label,
          date: activity.date,
          time: activity.startTime,
          lat: activity.lat,
          lng: activity.lng,
        });
      }
    }

    for (const reservation of this.reservations()) {
      if (reservation.lat != null && reservation.lng != null) {
        points.push({
          id: `reservation-${reservation.id}`,
          kind: 'reservation',
          title: reservation.title,
          label: RESERVATION_CATEGORIES[reservation.category].label,
          date: reservation.startsAt.slice(0, 10),
          time: reservation.startsAt.slice(11, 16),
          lat: reservation.lat,
          lng: reservation.lng,
        });
      }
    }

    return points.sort((a, b) => sortKey(a).localeCompare(sortKey(b)));
  });

  // Записи с въведена локация, която не е намерена на картата
  readonly unlocated = computed<string[]>(() => [
    ...this.activities()
      .filter((activity) => activity.location && (activity.lat == null || activity.lng == null))
      .map((activity) => activity.title),
    ...this.reservations()
      .filter((item) => item.location && (item.lat == null || item.lng == null))
      .map((item) => item.title),
  ]);
}
