import { Component, inject } from '@angular/core';
import { UserStore } from '../../services/user-store';
import { AuthService } from '../../services/auth.service';
import { AuthModalService } from '../../services/auth-modal.service';
import { EditProfileModalService } from '../../services/edit-profile-modal.service';

@Component({
  imports: [],
  selector: 'app-profile-header',
  templateUrl: './profile-header.html',
})
export class ProfileHeader {
  user = inject(UserStore).user;
  authenticated = inject(AuthService).authenticated;
  private readonly authModal = inject(AuthModalService);
  private readonly editProfileModal = inject(EditProfileModalService);

  edit() {
    this.editProfileModal.open();
  }

  signIn() {
    this.authModal.open('login');
  }
}
