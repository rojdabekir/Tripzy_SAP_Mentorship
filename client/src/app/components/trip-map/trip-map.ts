import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  effect,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import * as L from 'leaflet';
import { MAP_COLORS, MapPoint } from '../../models/map-point';

function pinIcon(color: string): L.DivIcon {
  return new L.DivIcon({
    className: '',
    html: `<span style="display:block;width:22px;height:22px;border-radius:9999px;background:${color};border:3px solid #fff;box-shadow:0 1px 5px rgba(0,0,0,.45)"></span>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
    popupAnchor: [0, -12],
  });
}

// Изграждаме DOM елементи с textContent, а не HTML низ, защото заглавията са въведени от потребителя
function popupContent(point: MapPoint): HTMLElement {
  const root = document.createElement('div');

  const title = document.createElement('strong');
  title.textContent = point.title;

  const info = document.createElement('div');
  info.textContent = `${point.label} · ${point.date}${point.time ? ` ${point.time}` : ''}`;

  root.append(title, info);
  return root;
}

@Component({
  selector: 'app-trip-map',
  templateUrl: './trip-map.html',
  host: { class: 'block h-full w-full' },
})
export class TripMap {
  readonly points = input<MapPoint[]>([]);
  readonly center = input<[number, number] | null>(null);
  readonly interactive = input(true);
  readonly showLegend = input(true);
  readonly selectedId = input<string | null>(null);

  private readonly container = viewChild.required<ElementRef<HTMLElement>>('container');

  private map: L.Map | null = null;
  private layer: L.LayerGroup | null = null;
  private readonly markers = new Map<string, L.Marker>();
  private readonly ready = signal(false);

  constructor() {
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      this.createMap(destroyRef);
    });

    // Прерисуваме пиновете при промяна на точките
    effect(() => {
      const points = this.points();
      if (!this.ready()) {
        return;
      }
      untracked(() => this.drawMarkers(points));
    });

    // Центрираме върху избрано място от списъка
    effect(() => {
      const id = this.selectedId();
      if (!this.ready() || !id) {
        return;
      }
      untracked(() => this.focusMarker(id));
    });
  }

  private createMap(destroyRef: DestroyRef) {
    const interactive = this.interactive();
    const element = this.container().nativeElement;

    const map = new L.Map(element, {
      zoomControl: interactive,
      dragging: interactive,
      scrollWheelZoom: interactive,
      doubleClickZoom: interactive,
      boxZoom: interactive,
      keyboard: interactive,
      touchZoom: interactive,
    });

    new L.TileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);

    this.layer = new L.LayerGroup().addTo(map);

    const center = this.center();
    map.setView(center ?? [20, 0], center ? 12 : 2);
    this.map = map;

    // Leaflet не знае кога контейнерът променя размера си
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(element);

    destroyRef.onDestroy(() => {
      observer.disconnect();
      map.remove();
    });

    this.ready.set(true);
  }

  private drawMarkers(points: MapPoint[]) {
    const map = this.map;
    const layer = this.layer;
    if (!map || !layer) {
      return;
    }

    layer.clearLayers();
    this.markers.clear();

    for (const point of points) {
      const marker = new L.Marker([point.lat, point.lng], {
        icon: pinIcon(MAP_COLORS[point.kind]),
        interactive: this.interactive(),
        keyboard: false,
      });

      if (this.interactive()) {
        marker.bindPopup(popupContent(point));
      }

      marker.addTo(layer);
      this.markers.set(point.id, marker);
    }

    if (points.length > 0) {
      const bounds = new L.LatLngBounds(
        points.map((point) => [point.lat, point.lng] as [number, number]),
      );
      map.fitBounds(bounds, { padding: [32, 32], maxZoom: 15 });
    }
  }

  private focusMarker(id: string) {
    const marker = this.markers.get(id);
    if (!marker || !this.map) {
      return;
    }

    this.map.flyTo(marker.getLatLng(), Math.max(this.map.getZoom(), 16));
    marker.openPopup();
  }
}
