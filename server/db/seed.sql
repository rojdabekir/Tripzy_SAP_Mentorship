BEGIN;

INSERT INTO destinations (city, country, country_code, duration, budget, lat, lng, image_url, tags)
VALUES
  ('Paris', 'France', 'FR', 5, '€€', 48.8566, 2.3522,
   '/images/destinations/paris.png', ARRAY['romantic', 'culture', 'architecture']),
  ('Rome', 'Italy', 'IT', 4, '€€', 41.9028, 12.4964,
   '/images/destinations/rome.jpg', ARRAY['history', 'culture', 'food']),
  ('Tokyo', 'Japan', 'JP', 9, '€€€', 35.6762, 139.6503,
   '/images/destinations/tokyo.jpg', ARRAY['culture', 'city life', 'food']),
  ('Barcelona', 'Spain', 'ES', 5, '€€', 41.3874, 2.1686,
   '/images/destinations/barcelona.jpg', ARRAY['beach', 'culture', 'food']),
  ('Lisbon', 'Portugal', 'PT', 4, '€', 38.7223, -9.1393,
   '/images/destinations/lisbon.png', ARRAY['culture', 'city life', 'coast']),
  ('Prague', 'Czechia', 'CZ', 4, '€', 50.0755, 14.4378,
   '/images/destinations/prague.png', ARRAY['history', 'architecture', 'culture']),
  ('Amsterdam', 'Netherlands', 'NL', 4, '€€', 52.3676, 4.9041,
   '/images/destinations/amsterdam.jpg', ARRAY['culture', 'canals', 'city life']),
  ('Santorini', 'Greece', 'GR', 6, '€€€', 36.3932, 25.4615,
   '/images/destinations/santorini.jpg', ARRAY['beach', 'romantic', 'landscapes']);

COMMIT;