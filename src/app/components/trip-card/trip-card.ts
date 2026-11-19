import { Component, input, output, computed } from '@angular/core';
import { Destination } from '../../models/destination';

@Component({
  imports: [],
  selector: 'app-trip-card',
  styleUrl: './trip-card.css',
  templateUrl: './trip-card.html',
})
export class TripCard {
  destination = input.required<Destination>();
  favoriteToggled = output<number>();

  backgroundImage = computed(
    () =>
      `linear-gradient(rgba(0, 0, 0, 0.3), rgba(0, 0, 0, 0.3)), url('${this.destination().image}')`,
  );
}
