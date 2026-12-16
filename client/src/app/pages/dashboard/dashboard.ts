import { Component, computed, inject } from '@angular/core';
import { ActivatedRoute, RouterOutlet } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { TripStore } from '../../services/trip-store';

@Component({
  imports: [RouterOutlet],
  selector: 'app-dashboard',
  templateUrl: './dashboard.html',
})
export class Dashboard {
  private readonly route = inject(ActivatedRoute);
  readonly tripStore = inject(TripStore);

  private readonly routeParams = toSignal(this.route.paramMap, {
    initialValue: this.route.snapshot.paramMap,
  });

  readonly trip = computed(() => {
    const id = Number(this.routeParams().get('tripId'));

    if (!Number.isInteger(id) || id <= 0) {
      return undefined;
    }

    return this.tripStore.trips().find((trip) => trip.id === id);
  });
}
