import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { PageHeader } from '../../components/page-header/page-header';
import { ProfileHeader } from '../../components/profile-header/profile-header';
import { Sidebar } from '../../components/sidebar/sidebar';

@Component({
  imports: [RouterOutlet, Sidebar, PageHeader, ProfileHeader],
  selector: 'app-main-layout',
  styleUrl: './main-layout.css',
  templateUrl: './main-layout.html',
})
export class MainLayout {
  private router = inject(Router);

  // Текущият адрес като signal, обновява се след всяка навигация
  private url = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  isProfile = computed(() => this.url().startsWith('/profile'));

  sidebarOpen = signal(false);

  toggleSidebar() {
    this.sidebarOpen.update((open) => !open);
  }

  closeSidebar() {
    this.sidebarOpen.set(false);
  }
}
