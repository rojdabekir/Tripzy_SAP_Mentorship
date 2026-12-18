CREATE TABLE destinations(
	id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
	city TEXT NOT NULL,
	country TEXT NOT NULL,
	country_code CHAR(2) NOT NULL,
	duration INT NOT NULL,
	budget TEXT NOT NULL,
	lat DOUBLE PRECISION,
	lng DOUBLE PRECISION,
	image_url TEXT,
	tags TEXT[] NOT NULL DEFAULT '{}'
);

-- за да няма дублирани градове
ALTER TABLE destinations ADD CONSTRAINT destinations_city_country_unique UNIQUE (city, country_code); 

CREATE TABLE users (
	id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
	first_name TEXT NOT NULL,
	last_name TEXT NOT NULL,
	email TEXT NOT NULL UNIQUE,
	password_hash TEXT NOT NULL,
	bio TEXT NOT NULL DEFAULT '',
	avatar TEXT NOT NULL DEFAULT '/avatars/default.png'
);

CREATE TABLE trips (
	id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
	user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
	city TEXT NOT NULL,
	country TEXT NOT NULL,
	country_code CHAR(2) NOT NULL,
	destination_image_url TEXT NOT NULL,
    flag_image_url TEXT NOT NULL,
	lat DOUBLE PRECISION,
	lng DOUBLE PRECISION,
	tags TEXT[] NOT NULL DEFAULT '{}',
	start_date DATE NOT NULL,
	end_date DATE NOT NULL,
	people INT NOT NULL DEFAULT 1 CHECK (people > 0),
	budget NUMERIC(10,2) NOT NULL CHECK (budget >= 0),
	from_city TEXT NOT NULL,
	transport TEXT NOT NULL CHECK (transport IN ('plane','train','bus','car','ship')),
	CHECK (end_date >= start_date)
);

ALTER TABLE trips
ADD COLUMN photo_author TEXT,
ADD COLUMN photo_author_url TEXT,
ADD COLUMN photo_source_url TEXT;

CREATE TABLE favorites (
	user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
	destination_id INT NOT NULL REFERENCES destinations(id) ON DELETE CASCADE,
	PRIMARY KEY (user_id, destination_id)
);


CREATE TABLE checklist_items (
	id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
	trip_id INT NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
	item TEXT NOT NULL CHECK (char_length(trim(item)) > 0),
	category TEXT NOT NULL DEFAULT 'other'
		CHECK (category IN ('documents','clothing','toiletries','health','electronics','money','other')),
	checked BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE INDEX idx_checklist_items_trip_id ON checklist_items(trip_id);

CREATE TABLE notes (
	id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
	trip_id INT NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
	title TEXT NOT NULL DEFAULT '' CHECK (char_length(title) <= 120),
	content TEXT NOT NULL CHECK (char_length(trim(content)) > 0 AND char_length(content) <= 5000),
	created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
	updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_notes_trip_id ON notes(trip_id);

CREATE TABLE activities (
	id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
	trip_id INT NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
	title TEXT NOT NULL CHECK (char_length(title) <= 120),
	category TEXT NOT NULL DEFAULT 'other'
		CHECK (category IN ('sightseeing','museum','hiking','beach','shopping','other')),
	date DATE NOT NULL,
	start_time TIME,
	end_time TIME,
	location TEXT,
	lat DOUBLE PRECISION CHECK (lat BETWEEN -90 AND 90),
	lng DOUBLE PRECISION CHECK (lng BETWEEN -180 AND 180),
	CHECK (end_time >= start_time)
);

CREATE INDEX idx_activities_trip_id_date ON activities(trip_id, date);
