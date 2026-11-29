# artgallery.web

A cold, minimal storefront for the single-artist Art Gallery project. It includes a home view, a searchable catalog, and an artist page.

## Run

```bash
npm install
cp .env.example .env
npm run dev
```

The dev server runs at `http://localhost:5173`. Set `VITE_API_BASE_URL` to the API origin. It defaults to `http://localhost:5048`.

## Data

The catalog reads `GET /api/public/paintings`. Search, medium, maximum price, ordering, and pagination are sent to that endpoint. If the API is unavailable, the UI shows the three seeded works and labels the state as seed data. Seed works have no photographs, so their cold abstract fields are labeled synthetic studies rather than presented as real artwork.

Registration and login call `POST /api/auth/register` and `POST /api/auth/login`. The returned token is stored for the browser tab. Cart, checkout, and admin flows are deliberately absent.