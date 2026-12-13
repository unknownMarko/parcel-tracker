# Parcel Tracker

## 1. Student and project

| | |
|---|---|
| Student ID | A26398 |
| Name | Marko Adámek |
| Project title | Parcel Tracker |
| Description | Web application for managing courier shipments, searching by description, city or recipient, and viewing the assigned courier. |
| Repository | https://github.com/unknownMarko/parcel-tracker |

## 2. Technology stack

- **Database:** MongoDB Atlas (free M0 cluster), database `courier`
- **Backend:** Node.js, Express 5, MongoDB Node.js Driver
- **Client:** React 19, Vite, TypeScript, shadcn/ui (Tailwind CSS v4), React Router
- **API testing tool:** curl

## 3. Data model

**Collection A: `shipments`** (main collection: list, search, add, edit, delete)

| Field | Type | Example | Notes |
|---|---|---|---|
| `tracking_number` | string | `"PKG1001"` | ID used in the API, format `PKG` + 4 digits, unique |
| `recipient_name` | string | `"Jana Nováková"` | required |
| `destination_city` | string | `"Bratislava"` | required |
| `weight_kg` | number | `2.4` | 0.1 to 30 |
| `status` | string | `"in_transit"` | `created`, `in_transit`, `delivered` or `returned` |
| `courier_id` | number | `101` | common field, refers to `couriers.courier_id` |
| `description` | string | `"Laptop in the original box, fragile, handle with care"` | optional |

**Collection B: `couriers`** (related collection)

| Field | Type | Example |
|---|---|---|
| `courier_id` | number | `101` |
| `name` | string | `"Peter Kováč"` |
| `phone` | string | `"+421 900 100 101"` |
| `vehicle` | string | `"van"` |
| `region` | string | `"Bratislava Region"` |

**Common field:** `shipments.courier_id` → `couriers.courier_id`. One courier delivers many shipments. MongoDB does not enforce this link, so the API checks that the courier exists before it saves a shipment.

Sample data: 8 shipments (`PKG1001` to `PKG1008`) and 5 couriers (`101` to `105`) in `database/`.

## 4. Text index

- **Collection:** `shipments`
- **Indexed fields:** `description`, `destination_city`, `recipient_name`
- **Command** (also in `database/indexes.txt`):

  ```js
  db.shipments.createIndex({ description: "text", destination_city: "text", recipient_name: "text" })
  ```

- **Text search query:**

  ```js
  db.shipments.find({ $text: { $search: "fragile" } })
  ```

- **How the API uses it:** `GET /api/shipments/search?query=fragile` runs the `$text` query above, adds the relevance score (`$meta: "textScore"`) and sorts the results by it, so the best match comes first. An empty query returns 400. The search ignores upper and lower case and diacritics, so `zilina` finds `Žilina`. The search box on the Home page calls this endpoint.

## 5. API endpoints

Base URL: `http://localhost:3000/api`

| # | Method | URL | Description | Status codes |
|---|---|---|---|---|
| 1 | GET | `/api/shipments` | All shipments, sorted by tracking number | 200, 500 |
| 2 | GET | `/api/shipments/:id` | One shipment by tracking number, e.g. `/api/shipments/PKG1001` | 200, 400, 404, 500 |
| 3 | GET | `/api/couriers/:id` | One courier by `courier_id`, e.g. `/api/couriers/101` | 200, 400, 404, 500 |
| 4 | GET | `/api/shipments/search?query=...` | Search shipments with the text index | 200, 400, 500 |
| 5 | POST | `/api/shipments` | Add a shipment (JSON body) | 201, 400, 409, 500 |
| 6 | PUT | `/api/shipments/:id` | Edit a shipment (JSON body with the fields to change) | 200, 400, 404, 500 |
| 7 | DELETE | `/api/shipments/:id` | Delete a shipment | 200, 400, 404, 500 |
| 8 | GET | `/api/couriers` | All couriers (used by the courier select in the form) | 200, 500 |

Validation for POST and PUT:

- `tracking_number`: required on POST, format `PKG` + 4 digits, must be unique (409 if it exists), cannot be changed with PUT
- `recipient_name`, `destination_city`: required, not empty
- `weight_kg`: number from 0.1 to 30
- `status`: one of `created`, `in_transit`, `delivered`, `returned` (default `created`)
- `courier_id`: whole number, the courier must exist in `couriers`
- `description`: optional text

Example POST body:

```json
{
  "tracking_number": "PKG1009",
  "recipient_name": "Martina Kollárová",
  "destination_city": "Nitra",
  "weight_kg": 1.5,
  "status": "created",
  "courier_id": 102,
  "description": "Books, not fragile"
}
```

## 6. How to run

Requirements: Node.js 22 or newer and a MongoDB Atlas cluster (the free M0 tier is enough).

**1. MongoDB Atlas**

- Create a database user and copy the connection string (Connect → Drivers).
- Add your IP address under Network Access.

**2. Backend** (first terminal)

```bash
cd backend
copy .env.example .env
```

On macOS or Linux use `cp .env.example .env`. Open `.env` and set `MONGODB_URI` to your connection string with your real password instead of `<db_password>`. If the password has special characters, write them URL-encoded, e.g. `@` as `%40`.

```bash
npm install
npm run seed
npm start
```

- `npm run seed` imports `database/couriers.json` and `database/shipments.json` into the database `courier` and creates the text index. It replaces the documents already in these two collections. You can also import the two JSON files with MongoDB Compass and run the command from `database/indexes.txt` in mongosh.
- `npm start` runs `node --env-file=.env server.js`. The API is ready when you see `API running at http://localhost:3000`.

**3. Client** (second terminal, the backend keeps running)

```bash
cd client
npm install
npm run dev
```

Open http://localhost:5173 in the browser. Vite forwards every `/api` request to the backend on port 3000.
