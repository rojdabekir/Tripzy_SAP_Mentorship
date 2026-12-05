import { Component, input, output } from '@angular/core';
import { CreateTripPrefill } from '../../services/create-trip-modal.service';

@Component({
  imports: [],
  selector: 'app-create-trip-form',
  templateUrl: './create-trip-form.html',
})
export class CreateTripForm {
  readonly prefill = input<CreateTripPrefill | null>(null);
  readonly cancelled = output<void>();
}
