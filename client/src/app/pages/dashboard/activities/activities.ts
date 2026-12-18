import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  Activity,
  ACTIVITY_CATEGORIES,
  ACTIVITY_CATEGORY_KEYS,
  ActivityCategory,
  ActivityInput,
} from '../../../models/activity';
import { ActivityStore } from '../../../services/activity-store';

@Component({
  selector: 'app-activities',
  imports: [FormsModule, DatePipe],
  templateUrl: './activities.html',
})
export class Activities {
  // името трябва да е tripId, за да се свърже с :tripId от маршрута
  readonly tripId = input.required<string>();

  protected store = inject(ActivityStore);

  // за шаблона
  protected categories = ACTIVITY_CATEGORIES;
  protected categoryKeys = ACTIVITY_CATEGORY_KEYS;

  // полета на формата
  protected title = signal('');
  protected category = signal<ActivityCategory>('sightseeing');
  protected date = signal('');
  protected startTime = signal('');
  protected endTime = signal('');
  protected location = signal('');

  protected editingId = signal<number | null>(null);
  protected saving = signal(false);
  protected formError = signal<string | null>(null);

  // Групира подредения списък по дата. Map пази реда на вмъкване,
  // а store-ът вече е сортиран, така че дните излизат хронологично.
  protected days = computed(() => {
    const groups = new Map<string, Activity[]>();
    for (const activity of this.store.activities()) {
      const list = groups.get(activity.date) ?? [];
      list.push(activity);
      groups.set(activity.date, list);
    }
    return [...groups].map(([date, items]) => ({ date, items }));
  });

  constructor() {
    effect(() => {
      const id = this.tripId();
      untracked(() => this.store.load(id));
    });
  }

  protected timeLabel(activity: Activity): string {
    if (activity.startTime && activity.endTime) {
      return `${activity.startTime} – ${activity.endTime}`;
    }
    if (activity.startTime) return activity.startTime;
    if (activity.endTime) return `until ${activity.endTime}`;
    return '';
  }

  protected async save() {
    const title = this.title().trim();

    if (!title) {
      this.formError.set('Please write a title.');
      return;
    }
    if (!this.date()) {
      this.formError.set('Please choose a date.');
      return;
    }
    if (this.startTime() && this.endTime() && this.endTime() < this.startTime()) {
      this.formError.set('End time must not be before start time.');
      return;
    }

    // празните полета се пращат като null (полетата са по избор)
    const input: ActivityInput = {
      title,
      category: this.category(),
      date: this.date(),
      startTime: this.startTime() || null,
      endTime: this.endTime() || null,
      location: this.location().trim() || null,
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
      this.formError.set(this.errorMessage(error, 'Could not save the activity. Try again.'));
    } finally {
      this.saving.set(false);
    }
  }

  protected startEdit(activity: Activity) {
    this.editingId.set(activity.id);
    this.title.set(activity.title);
    this.category.set(activity.category);
    this.date.set(activity.date);
    this.startTime.set(activity.startTime ?? '');
    this.endTime.set(activity.endTime ?? '');
    this.location.set(activity.location ?? '');
    this.formError.set(null);
  }

  protected cancelEdit() {
    this.resetForm();
  }

  protected async remove(activity: Activity) {
    if (!confirm('Delete this activity?')) return;
    try {
      await this.store.remove(this.tripId(), activity.id);
      if (this.editingId() === activity.id) this.resetForm();
    } catch (error) {
      this.formError.set(this.errorMessage(error, 'Could not delete the activity.'));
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
    this.title.set('');
    this.category.set('sightseeing');
    this.date.set('');
    this.startTime.set('');
    this.endTime.set('');
    this.location.set('');
    this.formError.set(null);
  }
}
