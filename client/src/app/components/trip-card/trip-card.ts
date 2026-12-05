import { Component, input, output, computed, inject } from '@angular/core';
import { Destination } from '../../models/destination';
import { CreateTripModalService } from '../../services/create-trip-modal.service';

@Component({
  imports: [],
  selector: 'app-trip-card',
  templateUrl: './trip-card.html',
})
export class TripCard {
  private readonly createTripModal = inject(CreateTripModalService);
  destination = input.required<Destination>();
  favoriteToggled = output<number>();

  backgroundImage = computed(
    () =>
      `linear-gradient(rgba(0, 0, 0, 0.3), rgba(0, 0, 0, 0.3)), url('${this.destination().image}')`,
  );

  openCreateTripModal() {
    this.createTripModal.open(this.destination());
  }
}
