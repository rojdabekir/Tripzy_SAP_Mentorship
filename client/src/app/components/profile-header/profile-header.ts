import { Component, inject } from '@angular/core';
import { UserStore } from '../../services/user-store';

@Component({
  imports: [],
  selector: 'app-profile-header',
  templateUrl: './profile-header.html',
})
export class ProfileHeader {
  user = inject(UserStore).user;
}
