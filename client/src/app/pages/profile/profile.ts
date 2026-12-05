import { DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { daysUntil, getTripStatus } from '../../models/trip';
import { DestinationStore } from '../../services/destination-store';
import { TripStore } from '../../services/trip-store';
import { AuthService } from '../../services/auth.service';

@Component({
  imports: [RouterLink, DatePipe],
  selector: 'app-profile',
  templateUrl: './profile.html',
})
export class Profile {
  private trips = inject(TripStore).trips;
  private destinations = inject(DestinationStore);
  readonly auth = inject(AuthService);
  readonly currentUser = this.auth.currentUser;

  stats = computed(() => {
    const trips = this.trips();
    const upcoming = trips.filter((trip) => getTripStatus(trip) === 'upcoming');
    const past = trips.filter((trip) => getTripStatus(trip) === 'past');

    return [
      { icon: 'bi-map-fill', value: trips.length, label: 'Total trips' },
      { icon: 'bi-calendar-check-fill', value: upcoming.length, label: 'Upcoming' },
      { icon: 'bi-heart-fill', value: this.destinations.favorites().length, label: 'Favourites' },
      { icon: 'bi-check-circle-fill', value: past.length, label: 'Completed' },
      {
        icon: 'bi-globe-europe-africa-fill',
        value: new Set(past.map((trip) => trip.country)).size,
        label: 'Visited countries',
      },
      {
        icon: 'bi-geo-fill',
        value: new Set(past.map((trip) => trip.city)).size,
        label: 'Visited cities',
      },
    ];
  });

  nextTrip = computed(() =>
    this.trips()
      .filter((trip) => getTripStatus(trip) === 'upcoming')
      .sort((a, b) => a.startDate.localeCompare(b.startDate))
      .at(0),
  );

  countdown = computed(() => {
    const trip = this.nextTrip();
    if (!trip) return '';

    const days = daysUntil(trip.startDate);
    return days === 1 ? 'Starts tomorrow' : `Starts in ${days} days`;
  });
}
