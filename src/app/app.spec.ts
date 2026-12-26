import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { App } from './app';
import { provideDataRepositories } from './services/data-providers';
import { mapProduct } from './models/iproduct';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([]), provideHttpClient(), ...provideDataRepositories()],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('maps legacy string image and quantity fields correctly', () => {
    const mapped = mapProduct({
      _id: 'abc123',
      name: 'Legacy Item',
      price: 50,
      quantity: 7,
      image: 'https://example.com/item.jpg',
    });
    expect(mapped).not.toBeNull();
    expect(mapped?.imageUrl).toBe('https://example.com/item.jpg');
    expect(mapped?.stock).toBe(7);
    expect(mapped?.category).toBe('general');
    expect(mapped?.slug).toBe('abc123');
  });

  it('filters out deleted products', () => {
    expect(
      mapProduct({
        _id: 'del1',
        name: 'Removed Item',
        price: 10,
        isDeleted: true,
      }),
    ).toBeNull();
  });
});
