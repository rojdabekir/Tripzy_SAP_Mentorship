import { Component, computed, inject } from '@angular/core';
import { ActivityStore } from '../../services/activity-store';
import { ReservationStore } from '../../services/reservation-store';
import { ACTIVITY_CATEGORIES } from '../../models/activity';
import { DatePipe } from '@angular/common';

const MAX_ITEMS = 5;

interface UpcomingItem {
  id: string;
  title: string;
  label: string;
  icon: string;
  date: string; // YYYY-MM-DD
  time: string | null; // HH:mm
}

const RESERVATION_UI: Record<string, { label: string; icon: string }> = {
  transport: { label: 'Transport', icon: 'bi-airplane' },
  restaurant: { label: 'Restaurant', icon: 'bi-fork-knife' },
  accommodation: { label: 'Accommodation', icon: 'bi-building' },
  event: { label: 'Event', icon: 'bi-ticket-perforated' },
  car_rental: { label: 'Car rental', icon: 'bi-key' },
  other: { label: 'Other', icon: 'bi-bookmark' },
};

const TRANSPORT_ICONS: Record<string, string> = {
  plane: 'bi-airplane',
  train: 'bi-train-front',
  bus: 'bi-bus-front',
  car: 'bi-car-front',
  ship: 'bi-water',
};

function iconClass(icon: string): string {
  return icon.startsWith('bi ') ? icon : `bi ${icon}`;
}

function localNow(): { date: string; dateTime: string } {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, '0');
  const date = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  return { date, dateTime: `${date}T${pad(now.getHours())}:${pad(now.getMinutes())}` };
}

const sortKey = (item: UpcomingItem) => `${item.date}T${item.time ?? '00:00'}`;

@Component({
  imports: [DatePipe],
  selector: 'app-upcoming',
  templateUrl: './upcoming.html',
})
export class Upcoming {
  private readonly activities = inject(ActivityStore).activities;
  private readonly reservations = inject(ReservationStore).reservations;

  readonly view = computed(() => {
    const now = localNow();

    const all: UpcomingItem[] = [
      ...this.activities().map((activity) => ({
        id: `activity-${activity.id}`,
        title: activity.title,
        label: ACTIVITY_CATEGORIES[activity.category].label,
        icon: iconClass(ACTIVITY_CATEGORIES[activity.category].icon),
        date: activity.date,
        time: activity.startTime ?? null,
      })),
      ...this.reservations().map((reservation) => {
        const ui = RESERVATION_UI[reservation.category] ?? RESERVATION_UI['other'];
        const icon =
          reservation.category === 'transport' && reservation.transportType
            ? TRANSPORT_ICONS[reservation.transportType]
            : ui.icon;

        return {
          id: `reservation-${reservation.id}`,
          title: reservation.title,
          label: ui.label,
          icon: iconClass(icon),
          date: reservation.startsAt.slice(0, 10),
          time: reservation.startsAt.slice(11, 16),
        };
      }),
    ].sort((a, b) => sortKey(a).localeCompare(sortKey(b)));

    const upcoming = all.filter((item) =>
      // дейност без час се брои за предстояща през целия ден
      item.time ? `${item.date}T${item.time}` >= now.dateTime : item.date >= now.date,
    );

    if (upcoming.length > 0) {
      return { passed: false, items: upcoming.slice(0, MAX_ITEMS) };
    }

    // Нищо предстоящо: показваме последните минали (по хронологичен ред)
    return { passed: true, items: all.slice(-MAX_ITEMS) };
  });
}
