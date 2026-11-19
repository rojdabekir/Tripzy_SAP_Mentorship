export interface TravelService {
  name: string;
  description: string;
  icon: string;
  image: string;
  url: string;
}

export interface ServiceCategory {
  title: string;
  icon: string;
  services: TravelService[];
}
