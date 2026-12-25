import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { API_URL } from '../api';
import { User } from '../models/user';

@Injectable({
  providedIn: 'root',
})
export class UserStore {
  private readonly http = inject(HttpClient);

  private readonly state = signal<User | null>(null);
  readonly user = this.state.asReadonly();

  constructor() {
    this.load();
  }

  async load() {
    const token = sessionStorage.getItem('token');

    if (!token) {
      this.state.set(null);
      return;
    }

    try {
      const user = await firstValueFrom(
        this.http.get<User>(`${API_URL}/user/me`, {
          headers: new HttpHeaders({
            Authorization: `Bearer ${token}`,
          }),
        }),
      );

      this.state.set(user);
    } catch (error) {
      console.error('Could not load user profile:', error);
      this.state.set(null);
    }
  }

  clear() {
    this.state.set(null);
  }

  private getAuthHeaders(): HttpHeaders {
    const token = sessionStorage.getItem('token');
    return new HttpHeaders(token ? { Authorization: `Bearer ${token}` } : {});
  }

  async update(data: User): Promise<void> {
    const updated = await firstValueFrom(
      this.http.patch<User>(`${API_URL}/user/me`, data, {
        headers: this.getAuthHeaders(),
      }),
    );

    this.state.set(updated);
  }

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await firstValueFrom(
      this.http.patch<void>(
        `${API_URL}/user/password`,
        { currentPassword, newPassword },
        { headers: this.getAuthHeaders() },
      ),
    );
  }
}
