import { Component, inject, model, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { DestinationStore } from '../../services/destination-store';
import { AuthModalService } from '../../services/auth-modal.service';

export type FormType = 'login' | 'register';

@Component({
  imports: [],
  selector: 'app-login-form',
  templateUrl: './login-form.html',
})
export class LoginForm {
  private router = inject(Router);
  private authService = inject(AuthService);
  private destinationStore = inject(DestinationStore);
  private authModal = inject(AuthModalService);

  formType = model<FormType>('login');

  errorMessage = signal('');
  loading = signal(false);

  tabs: { value: FormType; label: string }[] = [
    { value: 'login', label: 'Login' },
    { value: 'register', label: 'Register' },
  ];

  async onLogin(event: Event) {
    event.preventDefault();

    const form = event.target as HTMLFormElement;
    const formData = new FormData(form);

    const email = String(formData.get('email') ?? '');
    const password = String(formData.get('password') ?? '');

    this.loading.set(true);
    this.errorMessage.set('');

    try {
      await this.authService.login(email, password);
      await this.destinationStore.reload();
      this.authModal.close();
      this.router.navigate(['/home']);
    } catch (error: any) {
      this.errorMessage.set(error.error?.message ?? 'Unable to log in. Please try again.');
    } finally {
      this.loading.set(false);
    }
  }

  async onRegister(event: Event) {
    event.preventDefault();

    const form = event.target as HTMLFormElement;
    const formData = new FormData(form);

    const firstName = String(formData.get('first-name') ?? '');
    const lastName = String(formData.get('last-name') ?? '');
    const email = String(formData.get('email') ?? '');
    const password = String(formData.get('password') ?? '');

    this.loading.set(true);
    this.errorMessage.set('');

    try {
      await this.authService.register(firstName, lastName, email, password);
      await this.destinationStore.reload();
      this.authModal.close();
      this.router.navigate(['/home']);
    } catch (error: any) {
      this.errorMessage.set(error.error?.message ?? 'Unable to register. Please try again.');
    } finally {
      this.loading.set(false);
    }
  }

  continueAsGuest() {
    this.authService.logout();
    this.authModal.close();
    this.router.navigate(['/home']);
  }
}
