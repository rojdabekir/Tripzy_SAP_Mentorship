import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, effect, inject, signal, untracked } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { API_URL } from '../api';
import { CreateTripRequest, Trip, UpdateTripRequest } from '../models/trip';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root',
})
export class TripStore {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);

  private readonly state = signal<Trip[]>([]);
  readonly loading = signal(true);
  readonly error = signal(false);

  readonly trips = this.state.asReadonly();

  private getAuthHeaders(): HttpHeaders {
    const token = this.authService.token;

    return new HttpHeaders(token ? { Authorization: `Bearer ${token}` } : {});
  }

  constructor() {
    // При вход зарежда пътуванията, при изход ги изчиства
    effect(() => {
      const loggedIn = this.authService.authenticated();
      untracked(() => (loggedIn ? this.load() : this.reset()));
    });
  }

  private async load() {
    this.loading.set(true);
    this.error.set(false);
    try {
      const data = await firstValueFrom(
        this.http.get<Trip[]>(`${API_URL}/trips`, {
          headers: this.getAuthHeaders(),
        }),
      );

      this.state.set(data);
    } catch (err) {
      console.error('Failed to load trips', err);
      this.error.set(true);
    } finally {
      this.loading.set(false);
    }
  }

  async remove(id: number) {
    const previous = this.state();

    this.state.update((list) => list.filter((trip) => trip.id !== id));

    try {
      await firstValueFrom(
        this.http.delete(`${API_URL}/trips/${id}`, {
          headers: this.getAuthHeaders(),
        }),
      );
    } catch {
      this.state.set(previous);
    }
  }

  async create(data: CreateTripRequest): Promise<Trip> {
    const createdTrip = await firstValueFrom(
      this.http.post<Trip>(`${API_URL}/trips`, data, {
        headers: this.getAuthHeaders(),
      }),
    );

    this.state.update((list) => [...list, createdTrip]);

    return createdTrip;
  }

  async update(id: number, data: UpdateTripRequest): Promise<Trip> {
    const updated = await firstValueFrom(
      this.http.patch<Trip>(`${API_URL}/trips/${id}`, data, { headers: this.getAuthHeaders() }),
    );

    this.state.update((list) => list.map((trip) => (trip.id === id ? updated : trip)));
    return updated;
  }

  private reset() {
    this.state.set([]);
    this.error.set(false);
    this.loading.set(false);
  }
}
