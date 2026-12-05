import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CreateTripForm } from './create-trip-form';

describe('CreateTripForm', () => {
  let component: CreateTripForm;
  let fixture: ComponentFixture<CreateTripForm>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CreateTripForm],
    }).compileComponents();

    fixture = TestBed.createComponent(CreateTripForm);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
