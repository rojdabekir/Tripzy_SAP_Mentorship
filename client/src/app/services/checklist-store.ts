import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { API_URL } from '../api';
import { ChecklistCategory, ChecklistItem } from '../models/checklist';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class ChecklistStore {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);

  private readonly state = signal<ChecklistItem[]>([]);
  private tripId: number | null = null;

  readonly loading = signal(false);
  readonly error = signal(false);

  readonly items = this.state.asReadonly();
  readonly total = computed(() => this.state().length);
  readonly done = computed(() => this.state().filter((i) => i.checked).length);

  constructor() {
    // При вход или изход изчиства данните на предишния потребител
    effect(() => {
      this.authService.authenticated();
      untracked(() => this.reset());
    });
  }

  // Зарежда само ако списъкът не е вече зареден за това пътуване
  async load(tripId: number, force = false) {
    if (!force && this.tripId === tripId) return;

    this.tripId = tripId;
    this.state.set([]);
    this.loading.set(true);
    this.error.set(false);

    try {
      const data = await firstValueFrom(
        this.http.get<ChecklistItem[]>(this.url(), { headers: this.getAuthHeaders() }),
      );
      this.state.set(data);
    } catch (err) {
      console.error('Failed to load checklist', err);
      this.error.set(true);
      this.tripId = null; // за да може "Try again" да опита пак
    } finally {
      this.loading.set(false);
    }
  }

  async add(item: string, category: ChecklistCategory) {
    const created = await firstValueFrom(
      this.http.post<ChecklistItem>(
        this.url(),
        { item, category },
        { headers: this.getAuthHeaders() },
      ),
    );
    this.state.update((list) => [...list, created]);
  }

  async toggle(item: ChecklistItem) {
    const checked = !item.checked;
    this.setChecked(item.id, checked); // първо в екрана

    try {
      await firstValueFrom(
        this.http.patch(
          `${this.url()}/${item.id}`,
          { checked },
          { headers: this.getAuthHeaders() },
        ),
      );
    } catch (err) {
      console.error('Failed to update item', err);
      this.setChecked(item.id, !checked);
    }
  }

  async remove(id: number) {
    const previous = this.state();
    this.state.update((list) => list.filter((i) => i.id !== id));

    try {
      await firstValueFrom(
        this.http.delete(`${this.url()}/${id}`, { headers: this.getAuthHeaders() }),
      );
    } catch (err) {
      console.error('Failed to delete item', err);
      this.state.set(previous);
    }
  }

  private setChecked(id: number, checked: boolean) {
    this.state.update((list) => list.map((i) => (i.id === id ? { ...i, checked } : i)));
  }

  private reset() {
    this.tripId = null;
    this.state.set([]);
    this.error.set(false);
    this.loading.set(false);
  }

  private url() {
    return `${API_URL}/trips/${this.tripId}/checklist`;
  }

  private getAuthHeaders() {
    const token = this.authService.token;
    return new HttpHeaders(token ? { Authorization: `Bearer ${token}` } : {});
  }
}
