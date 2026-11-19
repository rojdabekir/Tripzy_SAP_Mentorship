import { Component, computed, input } from '@angular/core';
import { TravelService } from '../../models/travel-service';

@Component({
  imports: [],
  selector: 'app-service-card',
  styleUrl: './service-card.css',
  templateUrl: './service-card.html',
})
export class ServiceCard {
  service = input.required<TravelService>();

  backgroundImage = computed(
    () => `linear-gradient(rgba(0, 0, 0, 0.3), rgba(0, 0, 0, 0.3)), url('${this.service().image}')`,
  );
}
