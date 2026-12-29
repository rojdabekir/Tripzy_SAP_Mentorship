import { Component, inject, input, output } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  imports: [RouterLink, RouterLinkActive],
  selector: 'app-sidebar',
  templateUrl: './sidebar.html',
})
export class Sidebar {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  open = input(false);
  navigated = output<void>();

  navItems = [
    { label: 'My profile', path: '/profile', icon: 'bi-person' },
    { label: 'Home', path: '/home', icon: 'bi-house' },
    { label: 'Explore', path: '/explore', icon: 'bi-compass-fill' },
    { label: 'My trips', path: '/my-trips', icon: 'bi-luggage-fill' },
    { label: 'Favourites', path: '/favourites', icon: 'bi-heart' },
  ];

  logout() {
    this.authService.logout();
    this.navigated.emit();
    this.router.navigate(['/']);
  }
}
