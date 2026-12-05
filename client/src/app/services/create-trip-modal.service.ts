import { Injectable, signal } from '@angular/core';
import { Destination } from '../models/destination';

export interface CreateTripPrefill {
  city: string;
  country: string;
  budget: number;
  countryCode: string;
  image: string;
  tags: string[];
  lat: number | null;
  lng: number | null;
}

@Injectable({
  providedIn: 'root',
})
export class CreateTripModalService {
  readonly isOpen = signal(false);
  readonly prefill = signal<CreateTripPrefill | null>(null);

  private getBudgetAmount(budget: string): number {
    const euroSymbols = (budget.match(/€/g) ?? []).length;

    const budgetAmounts: Record<number, number> = {
      1: 1000,
      2: 2500,
      3: 5000,
    };

    return budgetAmounts[euroSymbols] ?? 1000;
  }

  open(destination?: Destination) {
    if (destination) {
      this.prefill.set({
        city: destination.city,
        country: destination.country,
        budget: this.getBudgetAmount(destination.budget),
        countryCode: destination.countryCode,
        image: destination.image,
        tags: destination.tags,
        lat: null,
        lng: null,
      });
    } else {
      this.prefill.set(null);
    }

    this.isOpen.set(true);
  }

  close() {
    this.isOpen.set(false);
    this.prefill.set(null);
  }
}
