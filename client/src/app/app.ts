import { Component, HostListener, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { LoginForm } from './components/login-form/login-form';
import { AuthModalService } from './services/auth-modal.service';
import { CreateTripForm } from './components/create-trip-form/create-trip-form';
import { CreateTripModalService } from './services/create-trip-modal.service';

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
}
