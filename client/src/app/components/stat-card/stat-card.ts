import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  imports: [RouterLink],
  selector: 'app-stat-card',
  templateUrl: './stat-card.html',
})
export class StatCard {
  readonly title = input.required<string>();
  readonly icon = input.required<string>();
  readonly value = input.required<string | number>();
  readonly subtitle = input('');
  readonly link = input.required<unknown[]>();
  readonly progress = input<number | null>(null);

  readonly background = input<string | null>(null);

  readonly backgroundImage = computed(() => {
    const url = this.background();
    return url ? `linear-gradient(rgba(0, 0, 0, 0.5), rgba(0, 0, 0, 0.5)), url('${url}')` : 'none';
  });
}
