import { Component, computed, inject, signal } from '@angular/core';
import { MyTripCard } from '../../components/my-trip-card/my-trip-card';
import { getTripStatus, TripStatus, Trip } from '../../models/trip';
import { TripStore } from '../../services/trip-store';
import { CreateTripModalService } from '../../services/create-trip-modal.service';

type TripFilter = 'all' | TripStatus;

@Component({
  imports: [MyTripCard],
  selector: 'app-my-trips',
  templateUrl: './my-trips.html',
})
export class MyTrips {
  store = inject(TripStore);
  readonly createTripModal = inject(CreateTripModalService);

  filter = signal<TripFilter>('all');

  tabs: { value: TripFilter; label: string }[] = [
    { value: 'all', label: 'All' },
    { value: 'upcoming', label: 'Upcoming' },
    { value: 'current', label: 'Current' },
    { value: 'past', label: 'Past' },
  ];

  visibleTrips = computed(() => {
    const filter = this.filter();
    const trips = this.store.trips();
    return filter === 'all' ? trips : trips.filter((trip) => getTripStatus(trip) === filter);
  });

  deleteTrip(id: number) {
    if (confirm('Delete this trip?')) {
      this.store.remove(id);
    }
  }

  editTrip(trip: Trip) {
    this.createTripModal.openForEdit(trip);
  }
}
