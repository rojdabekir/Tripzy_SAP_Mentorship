export interface MapPoint {
  id: string; // 'activity-4' или 'reservation-7'
  kind: 'activity' | 'reservation';
  title: string;
  label: string; // името на категорията
  date: string; // 'YYYY-MM-DD'
  time: string | null; // 'HH:MM'
  lat: number;
  lng: number;
}

export const MAP_COLORS: Record<MapPoint['kind'], string> = {
  activity: '#16a34a',
  reservation: '#f97316',
};
