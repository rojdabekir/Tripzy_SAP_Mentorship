import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Note, NoteInput } from '../models/note';

const API = 'http://localhost:3000';

@Injectable({ providedIn: 'root' })
export class NotesStore {
  private http = inject(HttpClient);

  readonly notes = signal<Note[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly count = computed(() => this.notes().length);

  private getAuthHeaders() {
    return { Authorization: `Bearer ${sessionStorage.getItem('token')}` };
  }

  private url(tripId: string | number) {
    return `${API}/trips/${tripId}/notes`;
  }

  async load(tripId: string | number) {
    this.loading.set(true);
    this.error.set(null);
    this.notes.set([]); // да не се мигат бележки от предишна екскурзия
    try {
      const data = await firstValueFrom(
        this.http.get<Note[]>(this.url(tripId), { headers: this.getAuthHeaders() }),
      );
      this.notes.set(data);
    } catch {
      this.error.set('Could not load the notes.');
    } finally {
      this.loading.set(false);
    }
  }

  async add(tripId: string | number, input: NoteInput) {
    const created = await firstValueFrom(
      this.http.post<Note>(this.url(tripId), input, { headers: this.getAuthHeaders() }),
    );
    this.notes.update((list) => [created, ...list]); // най-новата е най-горе
  }

  async update(tripId: string | number, id: number, input: NoteInput) {
    const updated = await firstValueFrom(
      this.http.patch<Note>(`${this.url(tripId)}/${id}`, input, {
        headers: this.getAuthHeaders(),
      }),
    );
    this.notes.update((list) => list.map((n) => (n.id === id ? updated : n)));
  }

  async remove(tripId: string | number, id: number) {
    await firstValueFrom(
      this.http.delete(`${this.url(tripId)}/${id}`, { headers: this.getAuthHeaders() }),
    );
    this.notes.update((list) => list.filter((n) => n.id !== id));
  }
}
