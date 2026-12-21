import { pool } from "../db";

interface DestinationDetails {
  countryCode: string;
  image: string;
  flag: string;
  lat: number | null;
  lng: number | null;
  tags: string[];
  photoAuthor: string | null;
  photoAuthorUrl: string | null;
  photoSourceUrl: string | null;
}

interface NominatimResult {
  lat: string;
  lon: string;
  address?: {
    country?: string;
    country_code?: string;
  };
}

interface UnsplashPhoto {
  urls: {
    regular: string;
  };
  user: {
    name: string;
    links: {
      html: string;
    };
  };
  links: {
    html: string;
  };
}

interface UnsplashResponse {
  results: UnsplashPhoto[];
}

export class DestinationError extends Error {
  status: number;
  field?: "city" | "country";

  constructor(status: number, message: string, field?: "city" | "country") {
    super(message);
    this.status = status;
    this.field = field;
  }
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function addUnsplashAttributionParams(url: string): string {
  const result = new URL(url);
  result.searchParams.set("utm_source", "Tripzy");
  result.searchParams.set("utm_medium", "referral");
  return result.toString();
}

function createFlagUrl(countryCode: string): string {
  return `https://flagcdn.com/w160/${countryCode.toLowerCase()}.png`;
}

async function findExistingDestination(
  city: string,
  country: string,
): Promise<DestinationDetails | null> {
  const { rows } = await pool.query(
    `SELECT country_code AS "countryCode",
            image_url AS image,
            lat, lng, tags
     FROM destinations
     WHERE LOWER(city) = LOWER($1)
       AND LOWER(country) = LOWER($2)
     LIMIT 1`,
    [city, country],
  );

  if (rows.length === 0) {
    return null;
  }

  const destination = rows[0];

  if (!destination.image) {
    throw new Error("The saved destination does not have an image.");
  }

  const countryCode = String(destination.countryCode).trim();

  return {
    countryCode,
    image: destination.image,
    flag: createFlagUrl(countryCode),
    lat: destination.lat === null ? null : Number(destination.lat),
    lng: destination.lng === null ? null : Number(destination.lng),
    tags: destination.tags ?? [],
    photoAuthor: null,
    photoAuthorUrl: null,
    photoSourceUrl: null,
  };
}

async function searchNominatim(
  params: Record<string, string>,
  limit = 1,
): Promise<NominatimResult[]> {
  const contactEmail = process.env.NOMINATIM_CONTACT_EMAIL;

  const url = new URL("https://nominatim.openstreetmap.org/search");
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("addressdetails", "1");
  url.searchParams.set("limit", String(limit));
  url.searchParams.set("accept-language", "en");

  let response: Response;
  try {
    response = await fetch(url, {
      headers: {
        "User-Agent": `TripzyTravelPlanner/1.0${contactEmail ? ` (${contactEmail})` : ""}`,
      },
    });
  } catch {
    throw new DestinationError(
      502,
      "The location service is unavailable. Please try again in a moment.",
    );
  }

  if (!response.ok) {
    throw new DestinationError(
      502,
      "The location service is unavailable. Please try again in a moment.",
    );
  }

  return (await response.json()) as NominatimResult[];
}

async function findLocation(
  city: string,
  country: string,
): Promise<{ countryCode: string; lat: number; lng: number }> {
  const results = await searchNominatim({ city, country });
  const location = results[0];

  if (location?.address?.country_code) {
    return {
      countryCode: location.address.country_code.toUpperCase(),
      lat: Number(location.lat),
      lng: Number(location.lon),
    };
  }

  // 1) Съществува ли държавата?
  await sleep(1100);
  const countryResults = await searchNominatim({ country });
  if (countryResults.length === 0) {
    throw new DestinationError(
      400,
      `We couldn't find a country named "${country}". Please check the spelling.`,
      "country",
    );
  }

  // 2) Държавата е вярна. Има ли град с това име в друга държава?
  await sleep(1100);
  const cityResults = await searchNominatim({ city }, 5);
  const otherCountries = [
    ...new Set(
      cityResults
        .map((result) => result.address?.country)
        .filter((name): name is string => Boolean(name)),
    ),
  ];

  if (otherCountries.length > 0) {
    throw new DestinationError(
      400,
      `We couldn't find "${city}" in ${country}. A place with this name exists in: ${otherCountries.join(", ")}.`,
      "city",
    );
  }

  // 3) Няма такъв град никъде, най-вероятно е правописна грешка
  throw new DestinationError(
    400,
    `We couldn't find a city named "${city}". Please check the spelling.`,
    "city",
  );
}

async function findDestinationImage(
  city: string,
  country: string,
): Promise<{
  image: string;
  photoAuthor: string;
  photoAuthorUrl: string;
  photoSourceUrl: string;
}> {
  const accessKey = process.env.UNSPLASH_ACCESS_KEY;

  if (!accessKey) {
    throw new Error("Unsplash API key is missing.");
  }

  const url = new URL("https://api.unsplash.com/search/photos");
  url.searchParams.set("query", `${city} ${country}`);
  url.searchParams.set("orientation", "landscape");
  url.searchParams.set("per_page", "1");

  let response: Response;
  try {
    response = await fetch(url, {
      headers: {
        Authorization: `Client-ID ${accessKey}`,
      },
    });
  } catch {
    throw new DestinationError(
      502,
      "We couldn't load a photo for this destination. Please try again.",
    );
  }

  const data = (await response.json()) as UnsplashResponse;
  const photo = data.results[0];

  if (!photo) {
    throw new DestinationError(
      400,
      "We couldn't find a photo for this destination. Try a bigger nearby city.",
      "city",
    );
  }

  return {
    image: photo.urls.regular,
    photoAuthor: photo.user.name,
    photoAuthorUrl: addUnsplashAttributionParams(photo.user.links.html),
    photoSourceUrl: addUnsplashAttributionParams(photo.links.html),
  };
}

export async function resolveDestination(
  city: string,
  country: string,
): Promise<DestinationDetails> {
  const existingDestination = await findExistingDestination(city, country);

  if (existingDestination) {
    return existingDestination;
  }

  const location = await findLocation(city, country);
  const photo = await findDestinationImage(city, country);

  return {
    countryCode: location.countryCode,
    image: photo.image,
    flag: createFlagUrl(location.countryCode),
    lat: location.lat,
    lng: location.lng,
    tags: [],
    photoAuthor: photo.photoAuthor,
    photoAuthorUrl: photo.photoAuthorUrl,
    photoSourceUrl: photo.photoSourceUrl,
  };
}
