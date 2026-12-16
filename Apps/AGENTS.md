# Agent Instructions for Apps

**Architecture and context for the .NET services and shared libraries.**

Read the repo-root `AGENTS.md` for build, lint, and test commands, code style, and agent notes. For the
client app, read `WebClient/src/ClientApp/AGENTS.md`. This file covers what you only learn by reading
several components together.

## Request Flow

```
Client app (Expo + React Native: web, iOS, Android; Keycloak/BCSC auth)
  └── GatewayApi  (main orchestrating API)
        ├── Database (EF Core → PostgreSQL)  user profiles, comments, notes, emails
        ├── AccountDataAccess               PHSA account/identity API
        └── Domain microservices (Refit HTTP clients):
              Immunization, Medication, Laboratory,
              Encounter, ClinicalDocument, Patient
                  └── External systems:
                        PHSA health data APIs (v2 token exchange)
                        HCIM Client Registry (SOAP)
                        HNClient (HL7 → HN backend for medications)
                        ODRProxy (Online Drug Repository)
```

The **Admin** portal (Blazor WASM + ASP.NET Core) talks directly to the same `Database` delegates and shared
services rather than going through `GatewayApi`.

## Key Projects

| Project | Role |
|---|---|
| `GatewayApi` | Main API consumed by the client app; orchestrates user data |
| `WebClient` | ASP.NET Core host for the client app's web export (`dist/`); in development it proxies to the Expo dev server on port 5002. Also serves the native app's configuration, published through Kong at `/api/mobileservice/configuration` |
| `MobileEnvironment` | nginx container telling native builds which environments they may use (`/api/mobileservice/environment`) |
| `Admin/Server` + `Admin/Client` | Admin portal: Blazor WASM hosted by ASP.NET Core |
| `CommonUi` | Shared code for the Blazor projects; references only `CommonData` |
| `JobScheduler` | Hangfire server for background jobs (email queues, drug data loads, DB migrations, notification sync) |
| `Database` | EF Core `GatewayDbContext`, migrations, and repository-pattern delegates shared by all services |
| `DBMaintainer` | CLI for drug file loads and the startup project for EF migrations |
| `Common` | Shared infrastructure: auth, Redis caching, Service Bus messaging, auditing, Serilog, OpenTelemetry, Hangfire config, Swagger, Refit client factories |
| `CommonData` | Shared data models and validation |
| `AccountDataAccess` / `PatientDataAccess` | PHSA account and health-data access layers used by GatewayApi |
| `Offline` | Static "Site Maintenance" page |
| `AspireHost` | Aspire AppHost that runs the full local development environment (see its `README.md`) |

## Cross-Cutting Infrastructure (in `Common`)

- **Caching**: Redis via StackExchange.Redis; injected as `ICacheProvider`.
- **Messaging**: Azure Service Bus, with a DB outbox pattern as fallback.
- **Background jobs**: Hangfire + `Hangfire.PostgreSql`.
- **Observability**: Serilog (structured logs → Seq / App Insights) + OpenTelemetry (traces + metrics).
- **Auth**: Keycloak (BC Login Proxy, realm `health-gateway-gold`) with BCSC as IdP; PHSA services use a v2
  token-exchange pattern.
- **Report generation**: CDOGS (Common Document Generation Service) for docx/xlsx downloads.

## Data Access Pattern

Services use a layered delegate pattern:
- `IXxxDelegate` in `Database`: direct EF Core DB access.
- `IXxxService` in each service: business logic, calls delegates and other services.
- External API clients are Refit interfaces in each project's `Api/` folder (e.g., `Immunization/src/Api/IImmunizationApi.cs`);
  shared ones (CDOGS, Keycloak admin, token swap) are in `Common/src/Api/`.

## Project Conventions

- Solution-wide MSBuild properties are in `Directory.Build.props`.
- Test projects live at `<Service>/test/unit/` and use xUnit v3 + Moq, with Shouldly or FluentAssertions.
