import { Component, inject, model } from '@angular/core';
import { Router } from '@angular/router';

export type FormType = 'login' | 'register';

@Component({
  imports: [],
  selector: 'app-login-form',
  styleUrl: './login-form.css',
  templateUrl: './login-form.html',
})
export class LoginForm {
  private router = inject(Router);

  formType = model<FormType>('login');

  tabs: { value: FormType; label: string }[] = [
    { value: 'login', label: 'Login' },
    { value: 'register', label: 'Register' },
  ];

  onLogin(event: Event) {
    event.preventDefault();
    // По-късно тук ще проверяваме имейла и паролата
    this.router.navigate(['/home']);
  }

  onRegister(event: Event) {
    event.preventDefault();
    // По-късно тук ще създаваме акаунта
    this.router.navigate(['/home']);
  }

  continueAsGuest() {
    this.router.navigate(['/home']);
  }
}
