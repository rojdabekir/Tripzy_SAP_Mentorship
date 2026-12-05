import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { API_URL } from '../api';
import { UserStore } from './user-store';

interface AuthResponse {
  message: string;
  token: string;
  user: {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
    bio: string;
    avatar: string;
  };
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly userStore = inject(UserStore);
  readonly currentUser = signal<AuthResponse['user'] | null>(null);

  get token() {
    return sessionStorage.getItem('token');
  }

  get isLoggedIn() {
    return !!this.token;
  }

  async login(email: string, password: string) {
    const response = await firstValueFrom(
      this.http.post<AuthResponse>(`${API_URL}/auth/login`, {
        email,
        password,
      }),
    );

    this.saveSession(response);
  }

  async register(firstName: string, lastName: string, email: string, password: string) {
    const response = await firstValueFrom(
      this.http.post<AuthResponse>(`${API_URL}/auth/register`, {
        firstName,
        lastName,
        email,
        password,
      }),
    );

    this.saveSession(response);
  }

  private saveSession(response: AuthResponse) {
    sessionStorage.setItem('token', response.token);
    this.currentUser.set(response.user);
    void this.userStore.load();
  }

  logout() {
    sessionStorage.removeItem('token');
    this.currentUser.set(null);
    this.userStore.clear();
  }

  async loadCurrentUser() {
    const token = this.token;

    if (!token) {
      this.currentUser.set(null);
      return;
    }

    try {
      const user = await firstValueFrom(
        this.http.get<AuthResponse['user']>(`${API_URL}/user/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }),
      );

      this.currentUser.set(user);
    } catch {
      this.logout();
    }
  }
}
