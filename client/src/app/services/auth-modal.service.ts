import { Injectable, signal } from '@angular/core';

export type FormType = 'login' | 'register';

@Injectable({
  providedIn: 'root',
})
export class AuthModalService {
  readonly isOpen = signal(false);
  readonly formType = signal<FormType>('login');
  readonly message = signal('');

  open(type: FormType = 'login', message = '') {
    this.formType.set(type);
    this.message.set(message);
    this.isOpen.set(true);
  }

  close() {
    this.isOpen.set(false);
    this.message.set('');
  }
}
