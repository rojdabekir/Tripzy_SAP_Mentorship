import { ServiceCategory } from '../models/travel-service';

export const TRAVEL_CATEGORIES: ServiceCategory[] = [
  {
    title: 'Flights & Transportation',
    icon: 'bi-airplane',
    services: [
      {
        name: 'Skyscanner',
        description: 'Millions of cheap flights. One simple search.',
        icon: 'bi-airplane',
        image: '/images/transportation/plane.jpeg',
        url: 'https://www.skyscanner.net/',
      },
      {
        name: 'Trainline',
        description: 'Explore Europe effortlessly by train and bus',
        icon: 'bi-train-front',
        image: '/images/transportation/fast-train.png',
        url: 'https://www.thetrainline.com/',
      },
      {
        name: 'Flixbus',
        description: 'Trusted by 500+ million passengers.',
        icon: 'bi-bus-front',
        image: '/images/transportation/bus.png',
        url: 'https://www.flixbus.com/',
      },
      {
        name: 'CruiseBooking.com',
        description: 'BEST CRUISE DEALS',
        icon: 'bi-tsunami',
        image: '/images/transportation/cruise.png',
        url: 'https://www.cruisebooking.com/',
      },
    ],
  },
  {
    title: 'Accommodation',
    icon: 'bi-building',
    services: [
      {
        name: 'Booking.com',
        description: 'Search deals on hotels, homes, and much more...',
        icon: 'bi-building',
        image: '/images/accommodation/hotel.png',
        url: 'https://www.booking.com/',
      },
      {
        name: 'Airbnb',
        description: 'Belong Anywhere',
        icon: 'bi-door-open',
        image: '/images/accommodation/airbnb.png',
        url: 'https://www.airbnb.com/',
      },
    ],
  },
  {
    title: 'Car Rental',
    icon: 'bi-car-front',
    services: [
      {
        name: 'Rentalcars.com',
        description: 'Car Rental - Search, Compare & Save',
        icon: 'bi-car-front',
        image: '/images/car-rentals/car-rent.png',
        url: 'https://www.rentalcars.com/',
      },
      {
        name: 'DiscoverCars',
        description: 'Save up to 70% on car rentals. Clear prices, no surprises',
        icon: 'bi-car-front',
        image: '/images/car-rentals/car-rent.png',
        url: 'https://www.discovercars.com/',
      },
    ],
  },
];
