export interface Destination {
  id: number;
  city: string;
  country: string;
  duration: string;
  budget: '€' | '€€' | '€€€';
  image: string;
  favorite: boolean;
}
