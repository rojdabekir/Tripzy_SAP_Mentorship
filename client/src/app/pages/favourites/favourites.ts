import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TripCard } from '../../components/trip-card/trip-card';
import { DestinationStore } from '../../services/destination-store';
import { CreateTripModalService } from '../../services/create-trip-modal.service';

@Component({
  imports: [RouterLink, TripCard],
  selector: 'app-favourites',
  templateUrl: './favourites.html',
})
export class Favourites {
  store = inject(DestinationStore);
  readonly createTripModal = inject(CreateTripModalService);
}
