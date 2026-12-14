BEGIN;

-- INSERT INTO users (
--     first_name,
--     last_name,
--     email,
--     password_hash,
--     bio,
--     avatar
-- )
-- VALUES (
--     'Rozhda',
--     'Traveler',
--     'roz@example.com',
--     'SEED_ONLY_REPLACE_WITH_PASSWORD_HASH',
--     'Travel enthusiast',
--     '/avatars/default.png'
-- );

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

-- INSERT INTO trips (
--     user_id,
--     city,
--     country,
--     country_code,
--     destination_image_url,
--     flag_image_url,
--     tags,
--     start_date,
--     end_date,
--     people,
--     budget,
--     from_city,
--     transport
-- )
-- VALUES
-- (
--     1,
--     'Paris',
--     'France',
--     'FR',
--     '/images/destinations/paris.png',
--     '/images/flags/france.png',
--     ARRAY['Nature', 'Culture', 'Landscapes'],
--     '2026-12-12',
--     '2026-12-19',
--     2,
--     1800.00,
--     'Sofia',
--     'plane'
-- ),
-- (
--     1,
--     'Rome',
--     'Italy',
--     'IT',
--     '/images/destinations/rome.jpg',
--     '/images/flags/italy.png',
--     ARRAY['History', 'Food'],
--     '2026-11-20',
--     '2026-11-26',
--     4,
--     2200.00,
--     'Sofia',
--     'plane'
-- ),
-- (
--     1,
--     'Barcelona',
--     'Spain',
--     'ES',
--     '/images/destinations/barcelona.jpg',
--     '/images/flags/spain.png',
--     ARRAY['Beach', 'Culture', 'Food'],
--     '2026-10-05',
--     '2026-10-12',
--     3,
--     1500.00,
--     'Plovdiv',
--     'car'
-- ),
-- (
--     1,
--     'Tokyo',
--     'Japan',
--     'JP',
--     '/images/destinations/tokyo.jpg',
--     '/images/flags/japan.png',
--     ARRAY['Culture', 'City life'],
--     '2027-02-10',
--     '2027-02-20',
--     2,
--     3500.00,
--     'Sofia',
--     'plane'
-- );

COMMIT;