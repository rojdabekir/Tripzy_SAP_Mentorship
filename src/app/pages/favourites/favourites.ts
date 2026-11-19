import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TripCard } from '../../components/trip-card/trip-card';
import { DestinationStore } from '../../services/destination-store';

@Component({
  imports: [RouterLink, TripCard],
  selector: 'app-favourites',
  styleUrl: './favourites.css',
  templateUrl: './favourites.html',
})
export class Favourites {
  store = inject(DestinationStore);
}
