# Streaming Platform REST API (Mission 2)

Starter implementation connecting the Mission 1 MySQL schema to Node.js through a REST API.

## Scope

This starter implements CRUD for the `series_films` table:

- `GET /api/series-films` — list records, with pagination and optional filters.
- `GET /api/series-films/:id` — get one record by ID.
- `POST /api/series-films` — insert a record.
- `PATCH /api/series-films/:id` — update selected fields by ID.
- `DELETE /api/series-films/:id` — delete a record by ID.
- `GET /api/health` — check whether the HTTP API is running.

The SQL schema is included in `database/streaming_platform_schema.sql` and should match the database created in Mission 1.

<img width="1119" height="1182" alt="diagram-erd-streaming-platform drawio" src="https://github.com/user-attachments/assets/e0855965-aa88-4028-83df-f164359c8050" />


## Technology

- Node.js 24 LTS or newer (Node.js 26 is Active LTS as of December 2026).
- Express 5 for HTTP routing and middleware.
- `mysql2/promise` for a Promise-based MySQL connection pool and parameterized queries.
- `dotenv` for environment variables.
- `helmet` for common HTTP security headers.

## 1. Prepare the database

1. Start MySQL Server.
2. Open MySQL Workbench and connect to your local MySQL instance.
3. Open `database/streaming_platform_schema.sql` and execute it if the Mission 1 database has not been created yet.
4. Confirm that the `streaming_platform` schema and its tables are visible in the SCHEMAS panel.

Do not execute the schema repeatedly on a database that already contains data unless you understand the effect of each statement. The script uses `CREATE TABLE` statements and is intended for initial setup.

## 2. Install Node.js dependencies

Open a terminal in this project directory:

```bash
npm install
```

Check your installed versions:

```bash
node --version
npm --version
```

## 3. Configure the database connection

Copy `.env.example` to `.env`, then edit the values to match MySQL Workbench / your local MySQL Server:

```env
NODE_ENV=development
PORT=3000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=streaming_platform
DB_CONNECTION_LIMIT=10
```

Use the actual MySQL username and password configured on your computer. Never commit `.env` to Git; it is excluded by `.gitignore`.

## 4. Run the API

Development mode (restarts automatically when source files change):

```bash
npm run dev
```

Normal mode:

```bash
npm start
```

The server tests the MySQL connection before it starts listening. Expected terminal output includes a database connection message and `API listening at http://localhost:3000`.

Open this URL in a browser or Postman:

```http
GET http://localhost:3000/api/health
```

## 5. Test with Postman

Import both files from the `postman` folder:

- `Streaming Platform API.postman_collection.json`
- `Streaming Platform Local.postman_environment.json`

Select the `Streaming Platform Local` environment. Run requests in this order:

1. Health Check
2. Get All Series/Films
3. Create Series/Film
4. Get Created Series/Film
5. Patch Created Series/Film
6. Delete Created Series/Film

The Create request saves the returned record ID to the `createdSeriesFilmId` environment variable. Later requests use that value.

## Endpoints and example payload

### Create

```http
POST http://localhost:3000/api/series-films
Content-Type: application/json
```

```json
{
  "title": "The Example Film",
  "content_type": "film",
  "synopsis": "An example record for API testing.",
  "release_year": 2026,
  "age_rating": "13+",
  "poster_url": "https://example.com/poster.jpg",
  "trailer_url": "https://example.com/trailer.mp4",
  "publication_status": "draft"
}
```

### List and filter

```http
GET http://localhost:3000/api/series-films?page=1&limit=10&content_type=film&publication_status=draft
```

Search title and synopsis using the table's FULLTEXT index:

```http
GET http://localhost:3000/api/series-films?q=example
```

Supported sort fields: `created_at`, `updated_at`, `title`, `release_year`. Sort order: `asc` or `desc`.

### Get one

```http
GET http://localhost:3000/api/series-films/1
```

### Partial update

```http
PATCH http://localhost:3000/api/series-films/1
Content-Type: application/json
```

```json
{
  "publication_status": "published",
  "synopsis": "Updated synopsis."
}
```

### Delete

```http
DELETE http://localhost:3000/api/series-films/1
```

A record may not be deletable if it is referenced by rows in `episode_movies`, because the Mission 1 schema deliberately uses `ON DELETE RESTRICT` for that relationship. The API returns HTTP 409 in that case.

## Project structure

```text
streaming-platform-api/
├── database/
│   └── streaming_platform_schema.sql
├── postman/
│   ├── Streaming Platform API.postman_collection.json
│   └── Streaming Platform Local.postman_environment.json
├── src/
│   ├── config/
│   │   ├── database.js
│   │   └── env.js
│   ├── controllers/
│   │   └── seriesFilm.controller.js
│   ├── middlewares/
│   │   ├── errorHandler.js
│   │   └── notFound.js
│   ├── routes/
│   │   └── seriesFilm.routes.js
│   ├── services/
│   │   └── seriesFilm.service.js
│   ├── utils/
│   │   ├── AppError.js
│   │   └── seriesFilm.validation.js
│   ├── app.js
│   └── server.js
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## Architecture

`Route -> Controller -> Service -> MySQL Pool -> MySQL Database`

- Route maps HTTP methods and URL paths to controller functions.
- Controller handles HTTP input/output and calls the service.
- Service contains SQL queries and database operations.
- Database config creates one reusable MySQL connection pool.
- Validation checks input before executing SQL.
- Error middleware maps known errors into JSON HTTP responses.

All query values are passed as parameters to `db.execute()`. Dynamic PATCH column names are taken only from a fixed allowlist. This avoids directly concatenating user-controlled values into SQL.

## Important development notes

- This is a learning / development API. Authentication and authorization are not implemented. Do not expose create, update, or delete endpoints publicly until suitable access control is added.
- The first resource is `series_films`, not every table in the database. The same route-controller-service pattern can later be repeated for `genres`, `episode_movies`, `packages`, `orders`, and `payments`.
- `id` is stored as MySQL `BIGINT UNSIGNED`; validation keeps URL IDs as strings to avoid JavaScript Number precision loss.
- API runtime and Postman execution must be verified on the user's local MySQL server; no connection to that server is available from this generated project.
