// import { Component, CUSTOM_ELEMENTS_SCHEMA, HostListener, signal } from '@angular/core';
// import '@lottiefiles/dotlottie-wc';
// import { FormType, LoginForm } from '../../components/login-form/login-form';

// @Component({
//   imports: [LoginForm],
//   schemas: [CUSTOM_ELEMENTS_SCHEMA],
//   selector: 'app-landing',
//   templateUrl: './landing.html',
// })
// export class Landing {
//   isModalOpen = signal(false);
//   formType = signal<FormType>('login');

//   openModal(type: FormType) {
//     this.formType.set(type);
//     this.isModalOpen.set(true);
//   }

//   closeModal() {
//     this.isModalOpen.set(false);
//   }

//   @HostListener('document:keydown.escape')
//   onEscape() {
//     this.closeModal();
//   }
// }

import { Component, CUSTOM_ELEMENTS_SCHEMA, inject } from '@angular/core';
import '@lottiefiles/dotlottie-wc';
import { AuthModalService } from '../../services/auth-modal.service';

@Component({
  imports: [],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  selector: 'app-landing',
  templateUrl: './landing.html',
})
export class Landing {
  readonly authModal = inject(AuthModalService);

  openModal(type: 'login' | 'register') {
    this.authModal.open(type);
  }
}
