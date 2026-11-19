import { Component, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  imports: [RouterLink, RouterLinkActive],
  selector: 'app-sidebar',
  styleUrl: './sidebar.css',
  templateUrl: './sidebar.html',
})
export class Sidebar {
  open = input(false);
  navigated = output<void>();

  navItems = [
    { label: 'My profile', path: '/profile', icon: 'bi-person' },
    { label: 'Home', path: '/home', icon: 'bi-house' },
    { label: 'Explore', path: '/explore', icon: 'bi-compass-fill' },
    { label: 'My trips', path: '/my-trips', icon: 'bi-luggage-fill' },
    { label: 'Favourites', path: '/favourites', icon: 'bi-heart' },
  ];
}
