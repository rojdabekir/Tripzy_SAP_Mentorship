# Tripzy

Tripzy is a responsive trip-organizer web app. Plan a trip, then keep everything about it in one place: reservations, activities, budget, notes, checklist, weather forecast and a map.

Built as part of the SAP Mentorship program.

## Features

- **Authentication** – register / log in from a modal on the landing page (JWT, passwords hashed with bcrypt)
- **Home, Explore, Favourites, My trips** – browse and manage trips
- **Create / Edit trip** – enter a city and country; the destination is resolved automatically (coordinates via OpenStreetMap Nominatim, cover photo via Unsplash) with precise error messages under the City / Country fields
- **Trip dashboard** with stat cards and sub-pages:
  - **Reservations** – flights, hotels, etc., with ticket photo uploads
  - **Activities** – categories: sightseeing, museum, hiking, beach, shopping, food, other
  - **Budget**
  - **Notes**
  - **Checklist**
  - **Map** – activities (green) and reservations (orange) on an OpenStreetMap map, filterable by day
- **Overview** – 15-day weather forecast (Open-Meteo), next upcoming activities / reservations, mini map
- **Profile** – edit name, email, bio, pick an avatar, change password
- Responsive layout with a collapsible sidebar on small screens

## Tech stack

| Part     | Technology                                                                                     |
| -------- | ---------------------------------------------------------------------------------------------- |
| Frontend | Angular 22 (standalone components, signals), Tailwind CSS v4, Bootstrap Icons, Leaflet         |
| Backend  | Node.js 22, Express 5, TypeScript (run with `tsx`), `pg`, `jsonwebtoken`, `bcryptjs`, `multer` |
| Database | PostgreSQL                                                                                     |
| Infra    | Docker + Docker Compose (database and server)                                                  |
| External | Nominatim (geocoding), Open-Meteo (forecast), Unsplash (photos), OpenStreetMap tiles           |

## Project structure

```
Tripzy_SAP_Mentorship/
├── client/                 # Angular app
│   ├── public/images/      # static images, including avatars
│   └── src/app/            # components, pages, services, stores, models
├── server/                 # Express API
│   ├── db/schema.sql       # database schema
│   ├── src/routes/         # auth, trips, activities, reservations, user, ...
│   ├── src/services/       # destination resolver, geocoder, ...
│   └── .env                # secrets (NOT committed)
└── docker-compose.yaml     # PostgreSQL + API server
```

## Running Tripzy on your own computer

### 1. Prerequisites

- [Git](https://git-scm.com/)
- [Node.js 22+](https://nodejs.org/) (includes npm)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (running)
- A free [Unsplash developer](https://unsplash.com/developers) account to get an Access Key

### 2. Clone the repository

```bash
git clone https://github.com/<your-username>/Tripzy_SAP_Mentorship.git
cd Tripzy_SAP_Mentorship
```

### 3. Configure the server

Create the file `server/.env` (it is git-ignored, never commit it). The variable names must match the ones used in `docker-compose.yaml` and the server code; see `server/.env.example` if present.

```env
# Database
POSTGRES_USER=tripzy_user
POSTGRES_PASSWORD=choose-a-password
POSTGRES_DB=tripzy

# Auth
JWT_SECRET=a-long-random-string

# External services
UNSPLASH_ACCESS_KEY=your-unsplash-access-key
NOMINATIM_CONTACT_EMAIL=you@example.com
```

`NOMINATIM_CONTACT_EMAIL` is sent in the User-Agent, as the Nominatim usage policy requires.

### 4. Start the database and the API

```bash
docker compose up --build -d
docker compose logs tripzy-server --tail 30
```

This starts:

- PostgreSQL – exposed on `localhost:5433`
- API server – `http://localhost:3000`

On the first start the database is created from `server/db/schema.sql`. Uploaded ticket photos are stored in the `tripzy_uploads` Docker volume.

> Database init scripts run only when the database is created for the first time. After changing the schema later, apply the SQL manually (for example in pgAdmin: host `localhost`, port `5433`) and update `schema.sql`. To start from scratch: `docker compose down -v` (this deletes all data).

### 5. Start the client

```bash
cd client
npm install
npm start        # or: ng serve
```

Open **http://localhost:4200**.

### 6. Try it

1. Click **Sign in**, switch to **Register** and create an account.
2. Create a trip (for example city `Paris`, country `France`).
3. Open the trip dashboard and add reservations, activities and notes.

## Useful commands

| Command                                       | Where     | What it does                       |
| --------------------------------------------- | --------- | ---------------------------------- |
| `docker compose up --build -d`                | root      | rebuild and start database + API   |
| `docker compose logs tripzy-server --tail 30` | root      | show recent server logs            |
| `docker compose down`                         | root      | stop the containers (data is kept) |
| `docker compose down -v`                      | root      | stop and delete all data           |
| `ng serve`                                    | `client/` | run the Angular dev server         |
| `ng build`                                    | `client/` | production build                   |

## Troubleshooting

- **"Could not create trip" / city or country not found** – check the spelling and use the English name (`Prague`, not `Praga`).
- **Map shows no pins** – pins are placed from the `location` text of activities and reservations. Type a recognisable place (for example `Eiffel Tower`). Entries without a found location are listed under the map.
- **Port already in use** – change the host ports in `docker-compose.yaml` (5433 for the database, 3000 for the API) or stop the program using them.
- **Server cannot connect to the database** – check that the values in `server/.env` match `docker-compose.yaml`, and that the database container is healthy (`docker compose ps`).

## Notes on external services

- **Nominatim** allows at most 1 request per second; the server throttles itself accordingly.
- **Open-Meteo** forecast covers the next 15 days, so a trip far in the future shows its forecast only when it gets closer.

## License

Educational project, created during the SAP Mentorship program.
