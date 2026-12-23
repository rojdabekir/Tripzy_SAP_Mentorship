interface NominatimHit {
  lat: string;
  lon: string;
}

export interface Point {
  lat: number;
  lng: number;
}

// Градът и държавата на екскурзията, за да търсим само в нейния район
export interface TripArea {
  city: string;
  country: string;
  lat: number | string | null;
  lng: number | string | null;
}

const AREA_RADIUS = 0.5; // градуса, около 50 км във всички посоки

// Nominatim позволява най-много 1 заявка в секунда, затова ги пускаме с пауза
let nextSlot = 0;
async function throttle() {
  const now = Date.now();
  const wait = Math.max(0, nextSlot - now);
  nextSlot = Math.max(now, nextSlot) + 1100;
  if (wait > 0) {
    await new Promise((resolve) => setTimeout(resolve, wait));
  }
}

// Връща координати или null. Не хвърля грешка: ако мястото не е намерено,
// записът пак се запазва, просто няма пин на картата.
export async function geocodePlace(
  place: string,
  area: TripArea,
): Promise<Point | null> {
  try {
    await throttle();

    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.searchParams.set("q", `${place}, ${area.city}, ${area.country}`);
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("limit", "1");

    // Ограничаваме търсенето до района на екскурзията, за да не излезе
    // място със същото име от друг град
    const centerLat = Number(area.lat);
    const centerLng = Number(area.lng);
    if (
      area.lat != null &&
      area.lng != null &&
      Number.isFinite(centerLat) &&
      Number.isFinite(centerLng)
    ) {
      // viewbox = ляво,горе,дясно,долу
      url.searchParams.set(
        "viewbox",
        [
          centerLng - AREA_RADIUS,
          centerLat + AREA_RADIUS,
          centerLng + AREA_RADIUS,
          centerLat - AREA_RADIUS,
        ].join(","),
      );
      url.searchParams.set("bounded", "1");
    }

    const contactEmail = process.env.NOMINATIM_CONTACT_EMAIL;
    const response = await fetch(url, {
      headers: {
        "User-Agent": `TripzyTravelPlanner/1.0${contactEmail ? ` (${contactEmail})` : ""}`,
      },
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) {
      return null;
    }

    const [hit] = (await response.json()) as NominatimHit[];
    if (!hit) {
      return null;
    }

    const point = { lat: Number(hit.lat), lng: Number(hit.lon) };
    return Number.isFinite(point.lat) && Number.isFinite(point.lng)
      ? point
      : null;
  } catch (error) {
    console.error("Geocoding failed:", error);
    return null;
  }
}

// При редакция не питаме Nominatim пак, ако локацията не е променена
export async function resolvePoint(
  location: string | null,
  previous: {
    location: string | null;
    lat: number | null;
    lng: number | null;
  } | null,
  area: TripArea,
): Promise<Point | null> {
  if (!location) {
    return null;
  }

  if (
    previous &&
    previous.location === location &&
    previous.lat != null &&
    previous.lng != null
  ) {
    return { lat: previous.lat, lng: previous.lng };
  }

  return geocodePlace(location, area);
}
