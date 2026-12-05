import { Component, computed, inject, signal } from '@angular/core';
import { ServiceCard } from '../../components/service-card/service-card';
import { TripCard } from '../../components/trip-card/trip-card';
import { TRAVEL_CATEGORIES } from '../../data/travel-services';
import { DestinationStore } from '../../services/destination-store';
import { AuthService } from '../../services/auth.service';
import { AuthModalService } from '../../services/auth-modal.service';
import { CreateTripModalService } from '../../services/create-trip-modal.service';

@Component({
  imports: [TripCard, ServiceCard],
  selector: 'app-explore',
  templateUrl: './explore.html',
})
export class Explore {
  store = inject(DestinationStore);
  readonly createTripModal = inject(CreateTripModalService);
  private authService = inject(AuthService);
  private authModal = inject(AuthModalService);
  categories = TRAVEL_CATEGORIES;

  query = signal('');
  showAll = signal(false);

  inspirations = computed(() => {
    const all = this.store.destinations();
    const q = this.query().trim().toLowerCase();

    if (q) {
      return all.filter(
        (d) => d.city.toLowerCase().includes(q) || d.country.toLowerCase().includes(q),
      );
    }
    return this.showAll() ? all : all.slice(0, 4);
  });

  onSearch(event: Event) {
    this.query.set((event.target as HTMLInputElement).value);
  }

  onFavoriteToggle(id: number) {
    if (!this.authService.isLoggedIn) {
      this.authModal.open('login', 'You need to log in to your account to save favourites.');
      return;
    }

    this.store.toggleFavorite(id);
  }
}
