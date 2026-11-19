import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TripCard } from '../../components/trip-card/trip-card';
import { DestinationStore } from '../../services/destination-store';

@Component({
  imports: [RouterLink, TripCard],
  selector: 'app-home',
  styleUrl: './home.css',
  templateUrl: './home.html',
})
export class Home {
  store = inject(DestinationStore);
  private popularIds = this.pickRandomIds(8);

  popular = computed(() => {
    const all = this.store.destinations();
    return this.popularIds.map((id) => all.find((d) => d.id === id)).filter((d) => d !== undefined);
  });

  private pickRandomIds(count: number): number[] {
    const ids = this.store.destinations().map((d) => d.id);

    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }

    return ids.slice(0, count);
  }

  scrollTo(section: HTMLElement, duration = 1500) {
    const offset = parseFloat(getComputedStyle(section).scrollMarginTop) || 0;
    const start = window.scrollY;
    const distance = section.getBoundingClientRect().top - offset;
    let startTime: number | null = null;

    const step = (now: number) => {
      startTime ??= now;
      const progress = Math.min((now - startTime) / duration, 1);

      const ease = progress < 0.5 ? 4 * progress ** 3 : 1 - Math.pow(-2 * progress + 2, 3) / 2;

      window.scrollTo(0, start + distance * ease);

      if (progress < 1) {
        requestAnimationFrame(step);
      }
    };

    requestAnimationFrame(step);
  }
}
