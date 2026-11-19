import { DatePipe } from '@angular/common';
import { Component, computed, input, output } from '@angular/core';
import { getTripStatus, Trip, TripStatus } from '../../models/trip';

const STATUS_STYLES: Record<TripStatus, { label: string; classes: string }> = {
  upcoming: { label: 'Upcoming', classes: 'bg-primary text-ink' },
  current: { label: 'Current', classes: 'bg-emerald-500 text-white' },
  past: { label: 'Past', classes: 'bg-slate-500 text-white' },
};

const BUDGET_LABELS: Record<Trip['budget'], string> = {
  '€': 'Budget',
  '€€': 'Economic',
  '€€€': 'Luxury',
};

@Component({
  imports: [DatePipe],
  selector: 'app-my-trip-card',
  styleUrl: './my-trip-card.css',
  templateUrl: './my-trip-card.html',
})
export class MyTripCard {
  trip = input.required<Trip>();
  deleted = output<number>();

  status = computed(() => STATUS_STYLES[getTripStatus(this.trip())]);
  budgetLabel = computed(() => BUDGET_LABELS[this.trip().budget]);

  days = computed(() => {
    const { startDate, endDate } = this.trip();
    const diff = new Date(endDate).getTime() - new Date(startDate).getTime();
    return Math.round(diff / 86_400_000) + 1;
  });

  backgroundImage = computed(
    () => `linear-gradient(rgba(0, 0, 0, 0.4), rgba(0, 0, 0, 0.4)), url('${this.trip().image}')`,
  );
}
