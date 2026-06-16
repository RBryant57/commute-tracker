# CommuteTracker — Angular 17 Frontend

Angular 17+ standalone frontend for the CommuteTracker REST API.

## API Base URL
`http://localhost:9000/CommuteTrackerService/api`

## Setup

```bash
npm install
npm start        # Dev server at http://localhost:4200
npm run build    # Production build → dist/commute-tracker/
```

## CORS (add to your .NET API for development)

```csharp
// Program.cs
builder.Services.AddCors(options => {
    options.AddDefaultPolicy(policy => {
        policy.WithOrigins("http://localhost:4200")
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});
app.UseCors();
```

## Pages

| Route | Description |
|-------|-------------|
| `/` | Dashboard — stats + recent commutes |
| `/commutes` | Commutes CRUD |
| `/commute-legs` | Commute Legs CRUD (filterable by commuteId) |
| `/routes` | Routes CRUD |
| `/destinations` | Destinations CRUD |
| `/delay-reasons` | Delay Reasons CRUD |
| `/fare-classes` | Fare Classes CRUD |
| `/route-types` | Route Types CRUD |
| `/pass-conditions` | Pass Conditions CRUD |

## Project Structure

```
src/app/
├── models/models.ts              # All entity interfaces
├── services/
│   ├── api.service.ts            # Generic HTTP base service
│   ├── entity.services.ts        # One service per entity
│   └── error.interceptor.ts      # Global error logging
├── shared/utils.ts               # DurationPipe + date helpers
└── components/
    ├── shared/
    │   ├── dashboard.component.ts
    │   └── lookup-table.component.ts
    ├── commutes/
    ├── commute-legs/
    ├── routes/
    ├── destinations/
    ├── delay-reasons/
    ├── fare-classes/
    ├── route-types/
    └── pass-conditions/
```
