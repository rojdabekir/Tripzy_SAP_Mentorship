import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { API_URL } from '../api';
import { CreateTripRequest, Trip } from '../models/trip';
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
    this.load();
  }

  private async load() {
    try {
      const data = await firstValueFrom(
        this.http.get<Trip[]>(`${API_URL}/trips`, {
          headers: this.getAuthHeaders(),
        }),
      );

      this.state.set(data);
      this.error.set(false);
    } catch {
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
}
