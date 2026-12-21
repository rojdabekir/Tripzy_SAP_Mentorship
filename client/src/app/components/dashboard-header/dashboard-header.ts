import { DatePipe } from '@angular/common';
import { Component, input, computed, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Trip } from '../../models/trip';

@Component({
  imports: [DatePipe, RouterLink],
  selector: 'app-dashboard-header',
  templateUrl: './dashboard-header.html',
})
export class DashboardHeader {
  trip = input.required<Trip>();
  title = input('Dashboard');
  menuClick = output<void>();

  backgroundImage = computed(
    () => `linear-gradient(rgba(0, 0, 0, 0.5), rgba(0, 0, 0, 0.5)), url('${this.trip().image}')`,
  );
}
