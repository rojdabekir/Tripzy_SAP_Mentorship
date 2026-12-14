import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { AuthService } from './auth.service';
import { firstValueFrom } from 'rxjs';
import { API_URL } from '../api';
import { Destination } from '../models/destination';

@Injectable({
  providedIn: 'root',
})
export class DestinationStore {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);

  private readonly state = signal<Destination[]>([]);
  readonly loading = signal(true);
  readonly error = signal(false);

  readonly destinations = this.state.asReadonly();
  readonly favorites = computed(() => this.state().filter((d) => d.favorite));

  constructor() {
    effect(() => {
      this.authService.authenticated(); // само следи промяната
      untracked(() => this.reload());
    });
  }

  async reload() {
    try {
      const headers = this.getAuthHeaders();

      const data = await firstValueFrom(
        this.http.get<Destination[]>(`${API_URL}/destinations`, { headers }),
      );

      this.state.set(data);
      this.error.set(false);
    } catch (error) {
      console.error('Error loading destinations:', error);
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
      const headers = this.getAuthHeaders();

      await firstValueFrom(
        favorite ? this.http.put(url, {}, { headers }) : this.http.delete(url, { headers }),
      );
    } catch (error) {
      console.error('Error updating favorite:', error);
      this.setFavorite(id, !favorite);
    }
  }

  private setFavorite(id: number, favorite: boolean) {
    this.state.update((list) => list.map((d) => (d.id === id ? { ...d, favorite } : d)));
  }

  private getAuthHeaders() {
    const token = this.authService.token;
    return new HttpHeaders(token ? { Authorization: `Bearer ${token}` } : {});
  }
}
