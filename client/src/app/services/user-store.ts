import { HttpClient } from '@angular/common/http';
import { Service, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { API_URL } from '../api';
import { User } from '../models/user';
@Service()
export class UserStore {
  private readonly http = inject(HttpClient);

  private readonly state = signal<User | null>(null);
  readonly user = this.state.asReadonly();

  constructor() {
    this.load();
  }

  private async load() {
    try {
      this.state.set(await firstValueFrom(this.http.get<User>(`${API_URL}/user`)));
    } catch {}
  }
}
