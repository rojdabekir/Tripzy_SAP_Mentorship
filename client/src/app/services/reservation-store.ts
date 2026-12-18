import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Reservation, ReservationInput } from '../models/reservation';

const API = 'http://localhost:3000';

// 'YYYY-MM-DDTHH:MM' се сравнява коректно като низ.
const byStart = (a: Reservation, b: Reservation) =>
  a.startsAt.localeCompare(b.startsAt) || a.id - b.id;

@Injectable({ providedIn: 'root' })
export class ReservationStore {
  private http = inject(HttpClient);

  readonly reservations = signal<Reservation[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly count = computed(() => this.reservations().length);

  private getAuthHeaders() {
    return { Authorization: `Bearer ${sessionStorage.getItem('token')}` };
  }

  private url(tripId: string | number) {
    return `${API}/trips/${tripId}/reservations`;
  }

  async load(tripId: string | number) {
    this.loading.set(true);
    this.error.set(null);
    this.reservations.set([]); // да не се виждат резервации от предишна екскурзия
    try {
      const data = await firstValueFrom(
        this.http.get<Reservation[]>(this.url(tripId), { headers: this.getAuthHeaders() }),
      );
      this.reservations.set(data);
    } catch {
      this.error.set('Could not load the reservations.');
    } finally {
      this.loading.set(false);
    }
  }

  async add(tripId: string | number, input: ReservationInput) {
    const created = await firstValueFrom(
      this.http.post<Reservation>(this.url(tripId), input, { headers: this.getAuthHeaders() }),
    );
    this.reservations.update((list) => [...list, created].sort(byStart));
  }

  async update(tripId: string | number, id: number, input: ReservationInput) {
    const updated = await firstValueFrom(
      this.http.patch<Reservation>(`${this.url(tripId)}/${id}`, input, {
        headers: this.getAuthHeaders(),
      }),
    );
    this.reservations.update((list) => list.map((r) => (r.id === id ? updated : r)).sort(byStart));
  }

  async remove(tripId: string | number, id: number) {
    await firstValueFrom(
      this.http.delete(`${this.url(tripId)}/${id}`, { headers: this.getAuthHeaders() }),
    );
    this.reservations.update((list) => list.filter((r) => r.id !== id));
  }
}
