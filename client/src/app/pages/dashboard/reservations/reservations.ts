import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  computed,
  DestroyRef,
  effect,
  HostListener,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  MEAL_TYPE_KEYS,
  MEAL_TYPES,
  MealType,
  RESERVATION_CATEGORIES,
  RESERVATION_CATEGORY_KEYS,
  Reservation,
  ReservationCategory,
  ReservationField,
  ReservationInput,
  TRANSPORT_TYPE_KEYS,
  TRANSPORT_TYPES,
  TransportType,
  TICKET_CATEGORIES,
  ReservationTicket,
} from '../../../models/reservation';
import { ReservationStore } from '../../../services/reservation-store';

// Ограниченията за снимките
const MAX_PHOTOS = 10;
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

// Снимка, избрана във формата, но още непратена към сървъра
interface PendingPhoto {
  key: number;
  file: File;
  title: string;
  previewUrl: string;
}

@Component({
  selector: 'app-reservations',
  imports: [FormsModule, DatePipe],
  templateUrl: './reservations.html',
})
export class Reservations {
  // името трябва да е tripId, за да се свърже с :tripId от маршрута
  readonly tripId = input.required<string>();

  protected store = inject(ReservationStore);

  // за шаблона
  protected categories = RESERVATION_CATEGORIES;
  protected categoryKeys = RESERVATION_CATEGORY_KEYS;
  protected transportTypes = TRANSPORT_TYPES;
  protected transportTypeKeys = TRANSPORT_TYPE_KEYS;
  protected mealTypes = MEAL_TYPES;
  protected mealTypeKeys = MEAL_TYPE_KEYS;

  // полета на формата
  protected category = signal<ReservationCategory>('transport');
  protected title = signal('');
  protected startsAt = signal('');
  protected endsAt = signal('');
  protected location = signal('');
  protected fromPlace = signal('');
  protected toPlace = signal('');
  protected transportType = signal<TransportType | ''>('');
  protected mealType = signal<MealType | ''>('');

  protected editingId = signal<number | null>(null);
  protected saving = signal(false);
  protected formError = signal<string | null>(null);

  protected pending = signal<PendingPhoto[]>([]);
  protected photoError = signal<string | null>(null);

  protected viewer = signal<{ url: string | null; loading: boolean } | null>(null);
  private nextKey = 0;
  private viewSeq = 0;

  // конфигурацията на избраната категория (кои полета, какви етикети)
  protected config = computed(() => RESERVATION_CATEGORIES[this.category()]);

  protected canHaveTickets = computed(() => TICKET_CATEGORIES.includes(this.category()));

  protected existingTickets = computed<ReservationTicket[]>(() => {
    const id = this.editingId();
    if (id === null) return [];
    return this.store.reservations().find((r) => r.id === id)?.tickets ?? [];
  });

  // Групира подредения списък по ден на началото
  protected days = computed(() => {
    const groups = new Map<string, Reservation[]>();
    for (const reservation of this.store.reservations()) {
      const day = reservation.startsAt.slice(0, 10);
      const list = groups.get(day) ?? [];
      list.push(reservation);
      groups.set(day, list);
    }
    return [...groups].map(([date, items]) => ({ date, items }));
  });

  constructor() {
    effect(() => {
      const id = this.tripId();
      untracked(() => this.store.load(id));
    });

    // освобождава временните адреси на снимките, когато страницата се затвори
    inject(DestroyRef).onDestroy(() => {
      this.pending().forEach((photo) => URL.revokeObjectURL(photo.previewUrl));
      this.revokeViewerUrl();
    });
  }

  @HostListener('document:keydown.escape')
  protected onEscape() {
    this.closePhoto();
  }

  protected has(field: ReservationField): boolean {
    return this.config().fields.includes(field);
  }

  protected isRequired(field: ReservationField): boolean {
    return this.config().required.includes(field);
  }

  protected fieldLabel(field: ReservationField): string {
    const config = this.config();
    switch (field) {
      case 'location':
        return 'Location';
      case 'fromPlace':
        return config.fromLabel ?? 'From';
      case 'toPlace':
        return config.toLabel ?? 'To';
      case 'transportType':
        return 'Transport type';
      case 'mealType':
        return 'Meal type';
      case 'endsAt':
        return config.endLabel ?? 'End';
    }
  }

  // Иконата в списъка: за транспорт - според вида (самолет, влак...)
  protected iconOf(reservation: Reservation): string {
    return reservation.transportType
      ? TRANSPORT_TYPES[reservation.transportType].icon
      : RESERVATION_CATEGORIES[reservation.category].icon;
  }

  // '08:30 – 11:00', а ако краят е в друг ден: '14:00 – 05.03 11:00'
  protected timeLabel(reservation: Reservation): string {
    const start = reservation.startsAt.slice(11);
    const endsAt = reservation.endsAt;
    if (!endsAt) return start;

    const sameDay = endsAt.slice(0, 10) === reservation.startsAt.slice(0, 10);
    const end = sameDay
      ? endsAt.slice(11)
      : `${endsAt.slice(8, 10)}.${endsAt.slice(5, 7)} ${endsAt.slice(11)}`;
    return `${start} – ${end}`;
  }

  protected details(reservation: Reservation): string {
    const parts: string[] = [];
    if (reservation.mealType) parts.push(MEAL_TYPES[reservation.mealType]);
    if (reservation.fromPlace && reservation.toPlace) {
      parts.push(`${reservation.fromPlace} → ${reservation.toPlace}`);
    }
    if (reservation.location) parts.push(reservation.location);
    return parts.join(' · ');
  }

  protected async save() {
    const title = this.title().trim();

    if (!title) {
      this.formError.set('Please write a title.');
      return;
    }
    if (!this.startsAt()) {
      this.formError.set(`${this.config().startLabel} is required.`);
      return;
    }
    for (const field of this.config().required) {
      if (!this.fieldValue(field)) {
        this.formError.set(`${this.fieldLabel(field)} is required.`);
        return;
      }
    }
    // при транспорт часовете са по местно време, затова краят може да е "преди" началото
    if (this.category() !== 'transport' && this.endsAt() && this.endsAt() < this.startsAt()) {
      this.formError.set('The end must not be before the start.');
      return;
    }

    // пращаме само полетата на избраната категория, останалите са null
    const optional = (field: ReservationField) =>
      this.has(field) ? this.fieldValue(field) || null : null;

    const input: ReservationInput = {
      category: this.category(),
      title,
      startsAt: this.startsAt(),
      endsAt: optional('endsAt'),
      location: optional('location'),
      fromPlace: optional('fromPlace'),
      toPlace: optional('toPlace'),
      transportType: this.has('transportType') ? this.transportType() || null : null,
      mealType: this.has('mealType') ? this.mealType() || null : null,
    };

    this.saving.set(true);
    this.formError.set(null);
    this.photoError.set(null);

    try {
      const editing = this.editingId();
      const saved =
        editing === null
          ? await this.store.add(this.tripId(), input)
          : await this.store.update(this.tripId(), editing, input);
      this.editingId.set(saved.id);

      if (this.canHaveTickets()) {
        const failure = await this.uploadPending(saved.id);
        if (failure) {
          this.formError.set(failure);
          return;
        }
      }
      this.resetForm();
    } catch (error) {
      this.formError.set(this.errorMessage(error, 'Could not save the reservation. Try again.'));
    } finally {
      this.saving.set(false);
    }
  }

  protected startEdit(reservation: Reservation) {
    this.clearPending();
    this.editingId.set(reservation.id);
    this.category.set(reservation.category);
    this.title.set(reservation.title);
    this.startsAt.set(reservation.startsAt);
    this.endsAt.set(reservation.endsAt ?? '');
    this.location.set(reservation.location ?? '');
    this.fromPlace.set(reservation.fromPlace ?? '');
    this.toPlace.set(reservation.toPlace ?? '');
    this.transportType.set(reservation.transportType ?? '');
    this.mealType.set(reservation.mealType ?? '');
    this.formError.set(null);
    this.photoError.set(null);
  }

  protected cancelEdit() {
    this.resetForm();
  }

  protected async remove(reservation: Reservation) {
    if (!confirm('Delete this reservation?')) return;
    try {
      await this.store.remove(this.tripId(), reservation.id);
      if (this.editingId() === reservation.id) this.resetForm();
    } catch (error) {
      this.formError.set(this.errorMessage(error, 'Could not delete the reservation.'));
    }
  }

  protected onFilesSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    input.value = ''; // за да може същият файл да се избере отново

    const errors: string[] = [];
    const accepted: PendingPhoto[] = [];
    let room = MAX_PHOTOS - this.existingTickets().length - this.pending().length;

    for (const file of files) {
      if (!PHOTO_TYPES.includes(file.type)) {
        errors.push(`${file.name}: only JPG, PNG or WebP images are allowed.`);
        continue;
      }
      if (file.size > MAX_PHOTO_BYTES) {
        errors.push(`${file.name}: the photo must be up to 5 MB.`);
        continue;
      }
      if (room <= 0) {
        errors.push(`You can attach up to ${MAX_PHOTOS} photos.`);
        break;
      }
      accepted.push({
        key: this.nextKey++,
        file,
        title: '',
        previewUrl: URL.createObjectURL(file),
      });
      room--;
    }

    this.photoError.set(errors.length ? errors.join(' ') : null);
    if (accepted.length) this.pending.update((list) => [...list, ...accepted]);
  }

  protected setPendingTitle(key: number, event: Event) {
    const title = (event.target as HTMLInputElement).value;
    this.pending.update((list) => list.map((p) => (p.key === key ? { ...p, title } : p)));
  }

  protected removePending(key: number) {
    const photo = this.pending().find((p) => p.key === key);
    if (photo) URL.revokeObjectURL(photo.previewUrl);
    this.pending.update((list) => list.filter((p) => p.key !== key));
  }

  // --- Снимки: вече качени ---

  protected viewExisting(ticket: ReservationTicket) {
    const reservationId = this.editingId();
    if (reservationId !== null) this.openPhoto(reservationId, ticket.id);
  }

  protected async renameTicket(ticket: ReservationTicket, event: Event) {
    const input = event.target as HTMLInputElement;
    const title = input.value.trim();
    const reservationId = this.editingId();

    if (reservationId === null || title === ticket.title) return;

    this.photoError.set(null);
    try {
      await this.store.renameTicket(this.tripId(), reservationId, ticket.id, title);
    } catch (error) {
      input.value = ticket.title;
      this.photoError.set(this.errorMessage(error, 'Could not rename the photo.'));
    }
  }

  protected async deleteExisting(ticket: ReservationTicket) {
    const reservationId = this.editingId();
    if (reservationId === null || !confirm('Delete this photo?')) return;

    this.photoError.set(null);
    try {
      await this.store.deleteTicket(this.tripId(), reservationId, ticket.id);
    } catch (error) {
      this.photoError.set(this.errorMessage(error, 'Could not delete the photo.'));
    }
  }

  // --- Модал със снимката ---

  protected async openPhoto(reservationId: number, ticketId: number) {
    const seq = ++this.viewSeq;
    this.revokeViewerUrl();
    this.viewer.set({ url: null, loading: true });

    try {
      const blob = await this.store.loadTicketImage(this.tripId(), reservationId, ticketId);
      if (seq !== this.viewSeq) return; // междувременно е затворен или е отворена друга
      this.viewer.set({ url: URL.createObjectURL(blob), loading: false });
    } catch {
      if (seq === this.viewSeq) this.viewer.set({ url: null, loading: false });
    }
  }

  protected closePhoto() {
    this.viewSeq++;
    this.revokeViewerUrl();
    this.viewer.set(null);
  }

  private revokeViewerUrl() {
    const url = this.viewer()?.url;
    if (url) URL.revokeObjectURL(url);
  }

  // Качва избраните снимки една по една. Връща текст на грешката или null.
  private async uploadPending(reservationId: number): Promise<string | null> {
    const failed: PendingPhoto[] = [];
    let message: string | null = null;

    for (const photo of this.pending()) {
      try {
        await this.store.uploadTicket(this.tripId(), reservationId, photo.file, photo.title.trim());
        URL.revokeObjectURL(photo.previewUrl);
      } catch (error) {
        failed.push(photo);
        message = this.errorMessage(error, `Could not upload ${photo.file.name}.`);
      }
    }

    this.pending.set(failed); // неуспешните остават, за да се опита пак
    return message === null ? null : `The reservation was saved, but: ${message}`;
  }

  private clearPending() {
    this.pending().forEach((photo) => URL.revokeObjectURL(photo.previewUrl));
    this.pending.set([]);
  }

  // Текущата стойност на поле от формата като низ
  private fieldValue(field: ReservationField): string {
    switch (field) {
      case 'location':
        return this.location().trim();
      case 'fromPlace':
        return this.fromPlace().trim();
      case 'toPlace':
        return this.toPlace().trim();
      case 'transportType':
        return this.transportType();
      case 'mealType':
        return this.mealType();
      case 'endsAt':
        return this.endsAt();
    }
  }

  // Вади текста от { message } на сървъра, ако го има
  private errorMessage(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse && typeof error.error?.message === 'string') {
      return error.error.message;
    }
    return fallback;
  }

  private resetForm() {
    this.editingId.set(null);
    this.category.set('transport');
    this.title.set('');
    this.startsAt.set('');
    this.endsAt.set('');
    this.location.set('');
    this.fromPlace.set('');
    this.toPlace.set('');
    this.transportType.set('');
    this.mealType.set('');
    this.formError.set(null);
    this.photoError.set(null);
    this.clearPending();
  }
}
