import { Component, effect, inject, input, signal, untracked } from '@angular/core';
import { Note } from '../../../models/note';
import { NotesStore } from '../../../services/notes-store';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  imports: [FormsModule, DatePipe],
  selector: 'app-notes',
  templateUrl: './notes.html',
})
export class Notes {
  // името трябва да е tripId, за да се свърже с :tripId от маршрута
  readonly tripId = input.required<string>();

  protected store = inject(NotesStore);

  protected title = signal('');
  protected content = signal('');
  protected editingId = signal<number | null>(null);
  protected saving = signal(false);
  protected formError = signal<string | null>(null);

  constructor() {
    effect(() => {
      const id = this.tripId();
      untracked(() => this.store.load(id));
    });
  }

  protected async save() {
    const content = this.content().trim();
    if (!content) {
      this.formError.set('Write something in the note first.');
      return;
    }

    this.saving.set(true);
    this.formError.set(null);

    const input = { title: this.title().trim(), content };
    try {
      const editing = this.editingId();
      if (editing === null) {
        await this.store.add(this.tripId(), input);
      } else {
        await this.store.update(this.tripId(), editing, input);
      }
      this.resetForm();
    } catch {
      this.formError.set('Could not save the note. Try again.');
    } finally {
      this.saving.set(false);
    }
  }

  protected startEdit(note: Note) {
    this.editingId.set(note.id);
    this.title.set(note.title);
    this.content.set(note.content);
    this.formError.set(null);
  }

  protected cancelEdit() {
    this.resetForm();
  }

  protected async remove(note: Note) {
    if (!confirm('Delete this note?')) return;
    try {
      await this.store.remove(this.tripId(), note.id);
      if (this.editingId() === note.id) this.resetForm();
    } catch {
      this.formError.set('Could not delete the note.');
    }
  }

  private resetForm() {
    this.editingId.set(null);
    this.title.set('');
    this.content.set('');
    this.formError.set(null);
  }
}
