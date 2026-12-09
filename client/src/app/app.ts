import { Component, HostListener, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { LoginForm } from './components/login-form/login-form';
import { AuthModalService } from './services/auth-modal.service';
import { CreateTripForm } from './components/create-trip-form/create-trip-form';
import { CreateTripModalService } from './services/create-trip-modal.service';
import { TripStore } from './services/trip-store';
import { CreateTripFormSubmission } from './components/create-trip-form/create-trip-form';

@Component({
  imports: [RouterOutlet, LoginForm, CreateTripForm],
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  readonly authModal = inject(AuthModalService);
  readonly createTripModal = inject(CreateTripModalService);

  @HostListener('document:keydown.escape')
  onEscape() {
    this.authModal.close();
    this.createTripModal.close();
  }

  readonly tripStore = inject(TripStore);
  readonly createTripError = signal('');

  async onCreateTrip(submission: CreateTripFormSubmission) {
    this.createTripError.set('');

    try {
      await this.tripStore.create({
        city: submission.city,
        country: submission.country,
        startDate: submission.startDate,
        endDate: submission.endDate,
        from: submission.from,
        transport: submission.transport,
        people: submission.people,
        budget: submission.budget,
      });

      this.createTripModal.close();
    } catch (error) {
      console.error('Error creating trip:', error);
      this.createTripError.set('Something went wrong while creating your trip. Please try again.');
    }
  }
}
