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

  private replace(updated: Reservation) {
    this.reservations.update((list) => list.map((r) => (r.id === updated.id ? updated : r)));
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

  async add(tripId: string | number, input: ReservationInput): Promise<Reservation> {
    const created = await firstValueFrom(
      this.http.post<Reservation>(this.url(tripId), input, { headers: this.getAuthHeaders() }),
    );
    this.reservations.update((list) => [...list, created].sort(byStart));
    return created;
  }

  async update(tripId: string | number, id: number, input: ReservationInput): Promise<Reservation> {
    const updated = await firstValueFrom(
      this.http.patch<Reservation>(`${this.url(tripId)}/${id}`, input, {
        headers: this.getAuthHeaders(),
      }),
    );
    this.reservations.update((list) => list.map((r) => (r.id === id ? updated : r)).sort(byStart));
    return updated;
  }

  async remove(tripId: string | number, id: number) {
    await firstValueFrom(
      this.http.delete(`${this.url(tripId)}/${id}`, { headers: this.getAuthHeaders() }),
    );
    this.reservations.update((list) => list.filter((r) => r.id !== id));
  }

  async uploadTicket(tripId: string | number, reservationId: number, file: File, title: string) {
    // multipart/form-data: Content-Type го слага браузърът сам (заедно с boundary)
    const body = new FormData();
    body.append('title', title);
    body.append('fileName', file.name);
    body.append('ticket', file);

    const updated = await firstValueFrom(
      this.http.post<Reservation>(`${this.url(tripId)}/${reservationId}/tickets`, body, {
        headers: this.getAuthHeaders(),
      }),
    );
    this.replace(updated);
  }

  async renameTicket(
    tripId: string | number,
    reservationId: number,
    ticketId: number,
    title: string,
  ) {
    const updated = await firstValueFrom(
      this.http.patch<Reservation>(
        `${this.url(tripId)}/${reservationId}/tickets/${ticketId}`,
        { title },
        { headers: this.getAuthHeaders() },
      ),
    );
    this.replace(updated);
  }

  async deleteTicket(tripId: string | number, reservationId: number, ticketId: number) {
    const updated = await firstValueFrom(
      this.http.delete<Reservation>(`${this.url(tripId)}/${reservationId}/tickets/${ticketId}`, {
        headers: this.getAuthHeaders(),
      }),
    );
    this.replace(updated);
  }

  // <img> не може да прати Authorization хедър, затова теглим снимката като blob
  loadTicketImage(tripId: string | number, reservationId: number, ticketId: number): Promise<Blob> {
    return firstValueFrom(
      this.http.get(`${this.url(tripId)}/${reservationId}/tickets/${ticketId}`, {
        headers: this.getAuthHeaders(),
        responseType: 'blob',
      }),
    );
  }
}
