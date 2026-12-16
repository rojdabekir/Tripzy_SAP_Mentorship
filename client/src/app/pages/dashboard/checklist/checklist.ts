import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { CHECKLIST_CATEGORIES, ChecklistCategory } from '../../../models/checklist';
import { ChecklistStore } from '../../../services/checklist-store';

@Component({
  imports: [],
  selector: 'app-checklist',
  templateUrl: './checklist.html',
})
export class Checklist {
  readonly store = inject(ChecklistStore);
  readonly tripId = input.required<string>();

  readonly errorMessage = signal('');

  readonly categories = (Object.keys(CHECKLIST_CATEGORIES) as ChecklistCategory[]).map((key) => ({
    key,
    ...CHECKLIST_CATEGORIES[key],
  }));

  readonly progress = computed(() =>
    this.store.total() ? Math.round((this.store.done() / this.store.total()) * 100) : 0,
  );

  // Само категориите, в които има елементи
  readonly groups = computed(() =>
    this.categories
      .map((category) => ({
        ...category,
        items: this.store.items().filter((item) => item.category === category.key),
      }))
      .filter((group) => group.items.length > 0),
  );

  constructor() {
    effect(() => {
      const id = Number(this.tripId());
      if (Number.isInteger(id)) {
        untracked(() => this.store.load(id));
      }
    });
  }

  retry() {
    this.store.load(Number(this.tripId()), true);
  }

  async onAdd(event: Event) {
    event.preventDefault();

    const form = event.target as HTMLFormElement;
    const data = new FormData(form);
    const item = String(data.get('item') ?? '').trim();
    const category = String(data.get('category')) as ChecklistCategory;

    if (!item) return;

    try {
      await this.store.add(item, category);
      form.reset();
      this.errorMessage.set('');
    } catch (error: any) {
      console.error('Failed to add item', error);
      this.errorMessage.set(error?.error?.message ?? 'Could not add the item. Please try again.');
    }
  }
}
