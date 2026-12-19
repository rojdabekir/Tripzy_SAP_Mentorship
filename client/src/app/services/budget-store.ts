import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { BudgetCategory, BudgetInput, BudgetItem } from '../models/budget';

const API = 'http://localhost:3000';

@Injectable({ providedIn: 'root' })
export class BudgetStore {
  private http = inject(HttpClient);

  readonly items = signal<BudgetItem[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly count = computed(() => this.items().length);

  // Сумите се събират в стотинки (цели числа), за да няма артефакти като 0.1 + 0.2
  readonly spent = computed(
    () => this.items().reduce((sum, item) => sum + Math.round(item.price * 100), 0) / 100,
  );

  // Разходите по категория, най-големият първи
  readonly byCategory = computed(() => {
    const cents = new Map<BudgetCategory, number>();
    for (const item of this.items()) {
      cents.set(item.category, (cents.get(item.category) ?? 0) + Math.round(item.price * 100));
    }
    return [...cents]
      .map(([category, total]) => ({ category, total: total / 100 }))
      .sort((a, b) => b.total - a.total);
  });

  private getAuthHeaders() {
    return { Authorization: `Bearer ${sessionStorage.getItem('token')}` };
  }

  private url(tripId: string | number) {
    return `${API}/trips/${tripId}/budget`;
  }

  async load(tripId: string | number) {
    this.loading.set(true);
    this.error.set(null);
    this.items.set([]); // да не се виждат разходи от предишна екскурзия
    try {
      const data = await firstValueFrom(
        this.http.get<BudgetItem[]>(this.url(tripId), { headers: this.getAuthHeaders() }),
      );
      this.items.set(data);
    } catch {
      this.error.set('Could not load the budget.');
    } finally {
      this.loading.set(false);
    }
  }

  async add(tripId: string | number, input: BudgetInput) {
    const created = await firstValueFrom(
      this.http.post<BudgetItem>(this.url(tripId), input, { headers: this.getAuthHeaders() }),
    );
    this.items.update((list) => [created, ...list]); // най-новият е най-горе
  }

  async update(tripId: string | number, id: number, input: BudgetInput) {
    const updated = await firstValueFrom(
      this.http.patch<BudgetItem>(`${this.url(tripId)}/${id}`, input, {
        headers: this.getAuthHeaders(),
      }),
    );
    this.items.update((list) => list.map((item) => (item.id === id ? updated : item)));
  }

  async remove(tripId: string | number, id: number) {
    await firstValueFrom(
      this.http.delete(`${this.url(tripId)}/${id}`, { headers: this.getAuthHeaders() }),
    );
    this.items.update((list) => list.filter((item) => item.id !== id));
  }
}
