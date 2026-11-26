import { Component, output } from '@angular/core';

@Component({
  imports: [],
  selector: 'app-page-header',
  templateUrl: './page-header.html',
})
export class PageHeader {
  menuClick = output<void>();
}
