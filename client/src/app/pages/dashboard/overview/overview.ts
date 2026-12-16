import { Component, computed, effect, inject, input, untracked } from '@angular/core';
import { StatCard } from '../../../components/stat-card/stat-card';
import { TripStore } from '../../../services/trip-store';
import { DASHBOARD_SECTIONS } from '../dashboard-sections';
import { ChecklistStore } from '../../../services/checklist-store';

@Component({
  imports: [StatCard],
  selector: 'app-overview',
  templateUrl: './overview.html',
})
export class Overview {
  private readonly store = inject(TripStore);
  readonly tripId = input.required<string>();
  private readonly checklist = inject(ChecklistStore);

  private readonly trip = computed(() =>
    this.store.trips().find((t) => t.id === Number(this.tripId())),
  );

  constructor() {
    effect(() => {
      const id = Number(this.tripId());
      if (Number.isInteger(id)) {
        untracked(() => this.checklist.load(id));
      }
    });
  }

  // Засега са примерни стойности, истинските ще идват от базата
  readonly cards = computed(() => [
    { section: DASHBOARD_SECTIONS.reservations, value: 0, subtitle: 'No bookings yet' },
    { section: DASHBOARD_SECTIONS.activities, value: 0, subtitle: 'Planned activities' },
    {
      section: DASHBOARD_SECTIONS.budget,
      value: `${this.trip()?.budget ?? 0} €`,
      subtitle: 'Planned budget',
      progress: 0,
    },
    { section: DASHBOARD_SECTIONS.notes, value: 0, subtitle: 'Notes' },
    {
      section: DASHBOARD_SECTIONS.checklist,
      value: `${this.checklist.done()}/${this.checklist.total()}`,
      subtitle: 'Completed',
      progress: this.checklist.total()
        ? Math.round((this.checklist.done() / this.checklist.total()) * 100)
        : 0,
    },
  ]);
}
