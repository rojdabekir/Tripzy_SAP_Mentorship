import { HttpClient } from '@angular/common/http';
import { Service, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { API_URL } from '../api';
import { Destination } from '../models/destination';

@Service()
export class DestinationStore {
  private readonly http = inject(HttpClient);

  private readonly state = signal<Destination[]>([]);
  readonly loading = signal(true);
  readonly error = signal(false);

  readonly destinations = this.state.asReadonly();
  readonly favorites = computed(() => this.state().filter((d) => d.favorite));

  constructor() {
    this.load();
  }

  private async load() {
    try {
      const data = await firstValueFrom(this.http.get<Destination[]>(`${API_URL}/destinations`));
      this.state.set(data);
    } catch {
      this.error.set(true);
    } finally {
      this.loading.set(false);
    }
  }

  async toggleFavorite(id: number) {
    const current = this.state().find((d) => d.id === id);
    if (!current) return;

    const favorite = !current.favorite;
    this.setFavorite(id, favorite);

    try {
      const url = `${API_URL}/destinations/${id}/favorite`;
      await firstValueFrom(favorite ? this.http.put(url, {}) : this.http.delete(url));
    } catch {
      this.setFavorite(id, !favorite);
    }
  }

  private setFavorite(id: number, favorite: boolean) {
    this.state.update((list) => list.map((d) => (d.id === id ? { ...d, favorite } : d)));
  }
}
