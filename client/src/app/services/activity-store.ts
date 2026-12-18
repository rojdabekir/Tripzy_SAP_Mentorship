import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Activity, ActivityInput } from '../models/activity';

const API = 'http://localhost:3000';

// Същата наредба като на сървъра: дата, после час (без час -> най-накрая), после id
const byDateTime = (a: Activity, b: Activity) =>
  a.date.localeCompare(b.date) ||
  (a.startTime ?? '99:99').localeCompare(b.startTime ?? '99:99') ||
  a.id - b.id;

@Injectable({ providedIn: 'root' })
export class ActivityStore {
  private http = inject(HttpClient);

  readonly activities = signal<Activity[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly count = computed(() => this.activities().length);

  private getAuthHeaders() {
    return { Authorization: `Bearer ${sessionStorage.getItem('token')}` };
  }

  private url(tripId: string | number) {
    return `${API}/trips/${tripId}/activities`;
  }

  async load(tripId: string | number) {
    this.loading.set(true);
    this.error.set(null);
    this.activities.set([]); // да не се виждат активности от предишна екскурзия
    try {
      const data = await firstValueFrom(
        this.http.get<Activity[]>(this.url(tripId), { headers: this.getAuthHeaders() }),
      );
      this.activities.set(data);
    } catch {
      this.error.set('Could not load the activities.');
    } finally {
      this.loading.set(false);
    }
  }

  async add(tripId: string | number, input: ActivityInput) {
    const created = await firstValueFrom(
      this.http.post<Activity>(this.url(tripId), input, { headers: this.getAuthHeaders() }),
    );
    this.activities.update((list) => [...list, created].sort(byDateTime));
  }

  async update(tripId: string | number, id: number, input: ActivityInput) {
    const updated = await firstValueFrom(
      this.http.patch<Activity>(`${this.url(tripId)}/${id}`, input, {
        headers: this.getAuthHeaders(),
      }),
    );
    this.activities.update((list) => list.map((a) => (a.id === id ? updated : a)).sort(byDateTime));
  }

  async remove(tripId: string | number, id: number) {
    await firstValueFrom(
      this.http.delete(`${this.url(tripId)}/${id}`, { headers: this.getAuthHeaders() }),
    );
    this.activities.update((list) => list.filter((a) => a.id !== id));
  }
}
