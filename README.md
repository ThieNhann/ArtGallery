# Art Gallery

A single-artist online gallery for browsing original paintings, managing a cart, and placing orders. Customers can pay by bank transfer or cash on delivery; the admin manages paintings, orders, and shop settings.

## Run locally

### Requirements

- .NET 11 SDK
- PostgreSQL
- Node.js and npm

Create a PostgreSQL database, then configure the API from the repository root:

```sh
cd ArtGallery.Api
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Host=localhost;Port=5432;Database=artgallery;Username=postgres;Password=YOUR_DB_PASSWORD"
dotnet user-secrets set "AdminSeed:Email" "admin@example.com"
dotnet user-secrets set "AdminSeed:Password" "CHOOSE_A_STRONG_PASSWORD"
dotnet user-secrets set "Jwt:Secret" "REPLACE_WITH_AT_LEAST_32_RANDOM_CHARACTERS"
```

The admin password must meet ASP.NET Identity's requirements: at least 8 characters, including uppercase and lowercase letters, a digit, and a symbol. Keep these values in User Secrets or environment variables, not in source control.

Apply the database migrations and start the API:

```sh
dotnet tool install --global dotnet-ef --version 11.0.0
dotnet ef database update
dotnet run --launch-profile http
```

Install the `dotnet-ef` tool once; skip the install command if it is already available. The API runs at `http://localhost:5048`. On startup it seeds the shop, sample categories and paintings, and the configured admin account.

In another terminal, start the frontend:

```sh
cd artgallery.web
npm install
npm run dev
```

Open `http://localhost:5173`. The frontend uses `http://localhost:5048` by default; set `VITE_API_BASE_URL` in `artgallery.web/.env` to override it.

Image uploads require Cloudinary credentials configured as `ImageStorage__Cloudinary__CloudName`, `ImageStorage__Cloudinary__ApiKey`, and `ImageStorage__Cloudinary__ApiSecret`. Browsing and checkout do not require them.

## Admin demo account

There are no hard-coded demo credentials in the repository. The admin account is created from `AdminSeed:Email` and `AdminSeed:Password` when the API starts; use the configured credentials to sign in. For a hosted demo, obtain the login details from the demo operator.

## Checkout flow

```mermaid
sequenceDiagram
    actor Customer
    participant Web as Storefront
    participant API
    participant DB as PostgreSQL
    actor Admin

    Customer->>Web: Submit checkout details and payment method
    Web->>API: POST /api/orders (authenticated)
    API->>DB: Validate cart; reserve paintings; create order and item snapshots
    API->>DB: Clear cart and commit transaction
    API-->>Web: Return pending order

    alt Bank transfer
        Note over API,DB: Reservation expires after the configured hold (20 minutes by default)
        Customer->>Admin: Pay by bank transfer
        Admin->>API: Confirm payment
        API->>DB: Mark order paid and paintings sold
    else Cash on delivery
        Admin->>API: Accept order (set Processing)
        API->>DB: Mark paintings sold
        Admin->>API: Update order through Shipped to Completed
    end

    opt Bank-transfer reservation expires or pending order is cancelled
        API->>DB: Cancel order and release paintings
    end
```

## Notes

- **The first load may be slow because the demo uses free-tier hosting.**
- The seed paintings are sample data and do not include photographs.
- The checkout flow reserves unique paintings to prevent concurrent purchases; expired or cancelled reservations return to the catalog.
