import { Component, input, output, signal, computed } from '@angular/core';
import { CreateTripPrefill } from '../../services/create-trip-modal.service';
import { Trip } from '../../models/trip';

type TransportOption = 'plane' | 'train' | 'bus' | 'car' | 'ship';

export interface CreateTripFormSubmission {
  city: string;
  country: string;
  startDate: string;
  endDate: string;
  from: string;
  transport: TransportOption;
  people: number;
  budget: number;
  prefill: CreateTripPrefill | null;
}

@Component({
  imports: [],
  selector: 'app-create-trip-form',
  templateUrl: './create-trip-form.html',
})
export class CreateTripForm {
  readonly prefill = input<CreateTripPrefill | null>(null);
  readonly cancelled = output<void>();
  readonly submitted = output<CreateTripFormSubmission>();
  readonly edited = output<void>();
  readonly serverError = input('');
  readonly serverErrorField = input<'city' | 'country' | ''>('');
  readonly errorMessage = signal('');

  readonly trip = input<Trip | null>(null);
  readonly isEdit = computed(() => this.trip() !== null);

  readonly transports: { value: TransportOption; label: string }[] = [
    { value: 'plane', label: 'Plane' },
    { value: 'train', label: 'Train' },
    { value: 'bus', label: 'Bus' },
    { value: 'car', label: 'Car' },
    { value: 'ship', label: 'Ship' },
  ];

  onSubmit(event: Event) {
    event.preventDefault();

    const form = event.target as HTMLFormElement;
    const formData = new FormData(form);

    const startDate = String(formData.get('start-date') ?? '');
    const endDate = String(formData.get('end-date') ?? '');

    if (endDate < startDate) {
      this.errorMessage.set('End date cannot be before start date.');
      return;
    }

    this.errorMessage.set('');

    this.submitted.emit({
      city: String(formData.get('city') ?? '').trim(),
      country: String(formData.get('country') ?? '').trim(),
      startDate,
      endDate,
      from: String(formData.get('from') ?? '').trim(),
      transport: formData.get('transport') as TransportOption,
      people: Number(formData.get('people')),
      budget: Number(formData.get('budget')),
      prefill: this.prefill(),
    });
  }
}
