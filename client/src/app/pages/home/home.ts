import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TripCard } from '../../components/trip-card/trip-card';
import { DestinationStore } from '../../services/destination-store';
import { AuthService } from '../../services/auth.service';
import { AuthModalService } from '../../services/auth-modal.service';
import { CreateTripModalService } from '../../services/create-trip-modal.service';

@Component({
  imports: [RouterLink, TripCard],
  selector: 'app-home',
  templateUrl: './home.html',
})
export class Home {
  readonly store = inject(DestinationStore);
  readonly createTripModal = inject(CreateTripModalService);
  private authService = inject(AuthService);
  private authModal = inject(AuthModalService);

  private allIds = computed(() => this.store.destinations().map((d) => d.id), {
    equal: (a, b) => a.length === b.length && a.every((id, i) => id === b[i]),
  });

  private popularIds = computed(() => this.shuffle(this.allIds()).slice(0, 8));

  popular = computed(() => {
    const all = this.store.destinations();
    return this.popularIds()
      .map((id) => all.find((d) => d.id === id))
      .filter((d) => d !== undefined);
  });

  private shuffle(ids: number[]): number[] {
    const result = [...ids];
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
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

  onFavoriteToggle(id: number) {
    if (!this.authService.isLoggedIn) {
      this.authModal.open('login', 'You need to log in to your account to save favourites.');
      return;
    }

    this.store.toggleFavorite(id);
  }
}
