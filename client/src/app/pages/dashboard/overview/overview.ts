import { Component, computed, inject, input } from '@angular/core';
import { StatCard } from '../../../components/stat-card/stat-card';
import { TripStore } from '../../../services/trip-store';
import { DASHBOARD_SECTIONS } from '../dashboard-sections';

@Component({
  imports: [StatCard],
  selector: 'app-overview',
  templateUrl: './overview.html',
})
export class Overview {
  private readonly store = inject(TripStore);

  readonly tripId = input.required<string>();
  private readonly trip = computed(() =>
    this.store.trips().find((t) => t.id === Number(this.tripId())),
  );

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
    { section: DASHBOARD_SECTIONS.checklist, value: '0/0', subtitle: 'Completed', progress: 0 },
  ]);
}
