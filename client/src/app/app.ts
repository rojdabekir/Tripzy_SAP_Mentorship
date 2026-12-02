import { Component, HostListener, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { LoginForm } from './components/login-form/login-form';
import { AuthModalService } from './services/auth-modal.service';

@Component({
  imports: [RouterOutlet, LoginForm],
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  readonly authModal = inject(AuthModalService);

  @HostListener('document:keydown.escape')
  onEscape() {
    this.authModal.close();
  }
}
