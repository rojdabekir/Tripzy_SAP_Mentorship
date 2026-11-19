import { Service, signal } from '@angular/core';
import { User } from '../models/user';

@Service()
export class UserStore {
  // Примерни данни. По-късно ще се попълват от формата за вход и регистрация
  private readonly state = signal<User>({
    firstName: 'Rozhda',
    lastName: 'Traveler',
    email: 'roz@example.com',
    bio: 'Travel enthusiast',
    avatar: '/avatars/default.png',
  });

  readonly user = this.state.asReadonly();
}
