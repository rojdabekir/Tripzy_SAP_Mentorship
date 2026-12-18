import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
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
} from '../../../models/reservation';
import { ReservationStore } from '../../../services/reservation-store';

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

  // конфигурацията на избраната категория (кои полета, какви етикети)
  protected config = computed(() => RESERVATION_CATEGORIES[this.category()]);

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

    try {
      const editing = this.editingId();
      if (editing === null) {
        await this.store.add(this.tripId(), input);
      } else {
        await this.store.update(this.tripId(), editing, input);
      }
      this.resetForm();
    } catch (error) {
      this.formError.set(this.errorMessage(error, 'Could not save the reservation. Try again.'));
    } finally {
      this.saving.set(false);
    }
  }

  protected startEdit(reservation: Reservation) {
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
  }
}
