import { DatePipe } from '@angular/common';
import { Component, computed, input, output } from '@angular/core';
import { getTripStatus, Trip, TRANSPORT_INFO, TripStatus } from '../../models/trip';
import { RouterLink } from '@angular/router';

const STATUS_STYLES: Record<TripStatus, { label: string; classes: string }> = {
  upcoming: { label: 'Upcoming', classes: 'bg-primary text-ink' },
  current: { label: 'Current', classes: 'bg-emerald-500 text-white' },
  past: { label: 'Past', classes: 'bg-slate-500 text-white' },
};

@Component({
  imports: [DatePipe, RouterLink],
  selector: 'app-my-trip-card',
  templateUrl: './my-trip-card.html',
})
export class MyTripCard {
  trip = input.required<Trip>();
  deleted = output<number>();
  edited = output<Trip>();

  status = computed(() => STATUS_STYLES[getTripStatus(this.trip())]);
  transport = computed(() => TRANSPORT_INFO[this.trip().transport]);

  days = computed(() => {
    const { startDate, endDate } = this.trip();
    const diff = new Date(endDate).getTime() - new Date(startDate).getTime();
    return Math.round(diff / 86_400_000) + 1;
  });

  backgroundImage = computed(
    () => `linear-gradient(rgba(0, 0, 0, 0.4), rgba(0, 0, 0, 0.4)), url('${this.trip().image}')`,
  );
}
