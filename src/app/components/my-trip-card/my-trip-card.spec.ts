import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MyTripCard } from './my-trip-card';

describe('MyTripCard', () => {
  let component: MyTripCard;
  let fixture: ComponentFixture<MyTripCard>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MyTripCard],
    }).compileComponents();

    fixture = TestBed.createComponent(MyTripCard);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
