import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { PageHeader } from '../../components/page-header/page-header';
import { ProfileHeader } from '../../components/profile-header/profile-header';
import { DashboardHeader } from '../../components/dashboard-header/dashboard-header';
import { Sidebar } from '../../components/sidebar/sidebar';
import { TripStore } from '../../services/trip-store';

@Component({
  imports: [RouterOutlet, Sidebar, PageHeader, ProfileHeader, DashboardHeader],
  selector: 'app-main-layout',
  templateUrl: './main-layout.html',
})
export class MainLayout {
  private router = inject(Router);
  private readonly tripStore = inject(TripStore);

  // Текущият адрес като signal, обновява се след всяка навигация
  private url = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  isProfile = computed(() => this.url().startsWith('/profile'));
  isDashboard = computed(() => this.url().startsWith('/dashboard'));
  // Намираме tripId от активния маршрут
  dashboardTrip = computed(() => {
    this.url();

    let currentRoute = this.router.routerState.snapshot.root;

    while (currentRoute) {
      const tripId = currentRoute.paramMap.get('tripId');

      if (tripId) {
        const id = Number(tripId);

        if (Number.isInteger(id) && id > 0) {
          return this.tripStore.trips().find((trip) => trip.id === id);
        }

        return undefined;
      }

      if (!currentRoute.firstChild) {
        break;
      }

      currentRoute = currentRoute.firstChild;
    }

    return undefined;
  });

  dashboardTitle = computed(() => {
    this.url();

    let currentRoute = this.router.routerState.snapshot.root;
    let title: string | undefined;

    while (currentRoute) {
      title = (currentRoute.data['title'] as string | undefined) ?? title;

      if (!currentRoute.firstChild) {
        break;
      }

      currentRoute = currentRoute.firstChild;
    }

    return title ?? 'Dashboard';
  });

  sidebarOpen = signal(false);

  toggleSidebar() {
    this.sidebarOpen.update((open) => !open);
  }

  closeSidebar() {
    this.sidebarOpen.set(false);
  }
}
