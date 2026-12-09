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

async function findLocation(
  city: string,
  country: string,
): Promise<{ countryCode: string; lat: number; lng: number }> {
  const contactEmail = process.env.NOMINATIM_CONTACT_EMAIL;

  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("city", city);
  url.searchParams.set("country", country);
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("addressdetails", "1");
  url.searchParams.set("limit", "1");

  const response = await fetch(url, {
    headers: {
      "User-Agent": `TripzyTravelPlanner/1.0${contactEmail ? ` (${contactEmail})` : ""}`,
    },
  });

  if (!response.ok) {
    throw new Error("Could not retrieve location information.");
  }

  const results = (await response.json()) as NominatimResult[];
  const location = results[0];

  if (!location?.address?.country_code) {
    throw new Error("The city and country could not be found.");
  }

  return {
    countryCode: location.address.country_code.toUpperCase(),
    lat: Number(location.lat),
    lng: Number(location.lon),
  };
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

  const response = await fetch(url, {
    headers: {
      Authorization: `Client-ID ${accessKey}`,
    },
  });

  if (!response.ok) {
    throw new Error("Could not retrieve a destination image.");
  }

  const data = (await response.json()) as UnsplashResponse;
  const photo = data.results[0];

  if (!photo) {
    throw new Error("No suitable image was found for this destination.");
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

  const [location, photo] = await Promise.all([
    findLocation(city, country),
    findDestinationImage(city, country),
  ]);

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
