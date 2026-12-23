import { Component, computed, effect, inject, input, untracked } from '@angular/core';
import { StatCard } from '../../../components/stat-card/stat-card';
import { TripStore } from '../../../services/trip-store';
import { DASHBOARD_SECTIONS } from '../dashboard-sections';
import { ChecklistStore } from '../../../services/checklist-store';
import { ReservationStore } from '../../../services/reservation-store';
import { ActivityStore } from '../../../services/activity-store';
import { NotesStore } from '../../../services/notes-store';
import { BudgetStore } from '../../../services/budget-store';
import { Forecast } from '../../../components/forecast/forecast';
import { Upcoming } from '../../../components/upcoming/upcoming';
import { TripMap } from '../../../components/trip-map/trip-map';
import { MapPoints } from '../../../services/map-points';
import { RouterLink } from '@angular/router';

// 1234.5 -> '1,234.50'
const money = (value: number) =>
  value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

@Component({
  imports: [StatCard, Forecast, Upcoming, TripMap, RouterLink],
  selector: 'app-overview',
  templateUrl: './overview.html',
})
export class Overview {
  private readonly store = inject(TripStore);
  readonly tripId = input.required<string>();
  private readonly checklist = inject(ChecklistStore);
  private readonly reservations = inject(ReservationStore);
  private readonly activities = inject(ActivityStore);
  private readonly notes = inject(NotesStore);
  private readonly budget = inject(BudgetStore);

  readonly points = inject(MapPoints).all;

  readonly mapCenter = computed<[number, number] | null>(() => {
    const trip = this.trip();
    return trip && trip.lat != null && trip.lng != null ? [trip.lat, trip.lng] : null;
  });

  private readonly trip = computed(() =>
    this.store.trips().find((t) => t.id === Number(this.tripId())),
  );

  constructor() {
    effect(() => {
      const id = Number(this.tripId());
      if (Number.isInteger(id)) {
        untracked(() => {
          this.checklist.load(id);
          this.reservations.load(id);
          this.activities.load(id);
          this.notes.load(id);
          this.budget.load(id);
        });
      }
    });
  }

  readonly cards = computed(() => {
    const planned = this.trip()?.budget ?? 0;
    const spent = this.budget.spent();

    return [
      {
        section: DASHBOARD_SECTIONS.reservations,
        value: this.reservations.count(),
        subtitle: this.reservations.count() ? 'Bookings' : 'No bookings yet',
      },
      {
        section: DASHBOARD_SECTIONS.activities,
        value: this.activities.count(),
        subtitle: this.activities.count() ? 'Planned activities' : 'No activities yet',
      },
      {
        section: DASHBOARD_SECTIONS.budget,
        value: `${money(spent)} €`,
        subtitle: planned > 0 ? `of ${money(planned)} € planned` : 'No planned budget',
        progress: planned > 0 ? Math.min(100, Math.round((spent / planned) * 100)) : 0,
      },
      {
        section: DASHBOARD_SECTIONS.notes,
        value: this.notes.count(),
        subtitle: this.notes.count() ? 'Notes' : 'No notes yet',
      },
      {
        section: DASHBOARD_SECTIONS.checklist,
        value: `${this.checklist.done()}/${this.checklist.total()}`,
        subtitle: 'Completed',
        progress: this.checklist.total()
          ? Math.round((this.checklist.done() / this.checklist.total()) * 100)
          : 0,
      },
    ];
  });
}
