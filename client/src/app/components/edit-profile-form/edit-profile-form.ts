import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AVATARS } from '../../models/avatars';
import { UserStore } from '../../services/user-store';

type Errors = Record<string, string>;

const INPUT_BASE =
  'w-full rounded-lg border px-4 py-3 outline-none transition focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100';

function toErrors(error: unknown, fallback: string): Errors {
  const body = error instanceof HttpErrorResponse ? error.error : null;
  const message = typeof body?.message === 'string' ? body.message : fallback;
  return typeof body?.field === 'string' ? { [body.field]: message } : { form: message };
}

@Component({
  imports: [FormsModule],
  selector: 'app-edit-profile-form',
  templateUrl: './edit-profile-form.html',
})
export class EditProfileForm {
  private readonly userStore = inject(UserStore);
  readonly closed = output<void>();
  readonly avatars = AVATARS;

  // Формата се създава наново при всяко отваряне на модала, затова снимката на данните е достатъчна
  private readonly initial = this.userStore.user();

  readonly firstName = signal(this.initial?.firstName ?? '');
  readonly lastName = signal(this.initial?.lastName ?? '');
  readonly email = signal(this.initial?.email ?? '');
  readonly bio = signal(this.initial?.bio ?? '');
  readonly avatar = signal(this.initial?.avatar ?? '');
  readonly errors = signal<Errors>({});
  readonly saving = signal(false);

  readonly showPassword = signal(false);
  readonly currentPassword = signal('');
  readonly newPassword = signal('');
  readonly confirmPassword = signal('');
  readonly passwordErrors = signal<Errors>({});
  readonly passwordSaving = signal(false);
  readonly passwordChanged = signal(false);

  inputClass(errors: Errors, field: string): string {
    return `${INPUT_BASE} ${errors[field] ? 'border-red-500' : 'border-gray-300'}`;
  }

  async save(event: Event) {
    event.preventDefault();
    this.errors.set({});
    this.saving.set(true);

    try {
      await this.userStore.update({
        firstName: this.firstName(),
        lastName: this.lastName(),
        email: this.email(),
        bio: this.bio(),
        avatar: this.avatar(),
      });
      this.closed.emit();
    } catch (error) {
      this.errors.set(toErrors(error, 'Could not save your profile. Please try again.'));
    } finally {
      this.saving.set(false);
    }
  }

  async changePassword(event: Event) {
    event.preventDefault();
    this.passwordErrors.set({});
    this.passwordChanged.set(false);

    if (this.newPassword() !== this.confirmPassword()) {
      this.passwordErrors.set({ confirmPassword: 'The passwords do not match.' });
      return;
    }

    this.passwordSaving.set(true);

    try {
      await this.userStore.changePassword(this.currentPassword(), this.newPassword());
      this.currentPassword.set('');
      this.newPassword.set('');
      this.confirmPassword.set('');
      this.passwordChanged.set(true);
    } catch (error) {
      this.passwordErrors.set(toErrors(error, 'Could not change your password. Please try again.'));
    } finally {
      this.passwordSaving.set(false);
    }
  }
}
