import { TestBed } from '@angular/core/testing';
import { DestinationStore } from './destination-store';

describe('DestinationStore', () => {
  let service: DestinationStore;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(DestinationStore);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
