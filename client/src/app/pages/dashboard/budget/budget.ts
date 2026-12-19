import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import {
  BUDGET_CATEGORIES,
  BUDGET_CATEGORY_KEYS,
  BudgetCategory,
  BudgetInput,
  BudgetItem,
} from '../../../models/budget';
import { BudgetStore } from '../../../services/budget-store';
import { TripStore } from '../../../services/trip-store';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  imports: [FormsModule, DecimalPipe],
  selector: 'app-budget',
  templateUrl: './budget.html',
})
export class Budget {
  // името трябва да е tripId, за да се свърже с :tripId от маршрута
  readonly tripId = input.required<string>();

  protected store = inject(BudgetStore);
  private trips = inject(TripStore);

  // за шаблона
  protected categories = BUDGET_CATEGORIES;
  protected categoryKeys = BUDGET_CATEGORY_KEYS;

  // полета на формата
  protected item = signal('');
  protected category = signal<BudgetCategory>('other');
  protected price = signal<number | null>(null);

  protected editingId = signal<number | null>(null);
  protected saving = signal(false);
  protected formError = signal<string | null>(null);

  // планираният бюджет е в самата екскурзия (trips.budget)
  protected planned = computed(
    () => this.trips.trips().find((t) => t.id === Number(this.tripId()))?.budget ?? 0,
  );
  protected hasPlan = computed(() => this.planned() > 0);

  protected remaining = computed(
    () => Math.round((this.planned() - this.store.spent()) * 100) / 100,
  );
  protected overBudget = computed(() => this.hasPlan() && this.remaining() < 0);

  // за лентата: 0-100
  protected percent = computed(() =>
    this.hasPlan() ? Math.min(100, Math.round((this.store.spent() / this.planned()) * 100)) : 0,
  );

  constructor() {
    effect(() => {
      const id = this.tripId();
      untracked(() => this.store.load(id));
    });
  }

  protected async save() {
    const item = this.item().trim();
    const price = this.price();

    if (!item) {
      this.formError.set('Please write what you spent on.');
      return;
    }
    if (price === null || !Number.isFinite(price) || price < 0) {
      this.formError.set('Please enter a valid price.');
      return;
    }

    // закръгляме до 2 цифри, защото сървърът не приема повече
    const input: BudgetInput = {
      item,
      category: this.category(),
      price: Math.round(price * 100) / 100,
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
      this.formError.set(this.errorMessage(error, 'Could not save the expense. Try again.'));
    } finally {
      this.saving.set(false);
    }
  }

  protected startEdit(entry: BudgetItem) {
    this.editingId.set(entry.id);
    this.item.set(entry.item);
    this.category.set(entry.category);
    this.price.set(entry.price);
    this.formError.set(null);
  }

  protected cancelEdit() {
    this.resetForm();
  }

  protected async remove(entry: BudgetItem) {
    if (!confirm('Delete this expense?')) return;
    try {
      await this.store.remove(this.tripId(), entry.id);
      if (this.editingId() === entry.id) this.resetForm();
    } catch (error) {
      this.formError.set(this.errorMessage(error, 'Could not delete the expense.'));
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
    this.item.set('');
    this.category.set('other');
    this.price.set(null);
    this.formError.set(null);
  }
}
