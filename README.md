# AI-driven ärendehantering

Ett system för felanmälan i fastigheter. Användare skickar in ärenden och handläggare hanterar dem.

## Teknik

- **Backend:** ASP.NET Core 10 (minimal API), Entity Framework Core, PostgreSQL
- **Frontend:** Angular, TypeScript, Tailwind CSS
- **Tester:** xUnit-integrationstester mot en riktig PostgreSQL via Testcontainers

## Kom igång

Krav: .NET 10 SDK, Node.js och Docker.

```bash
docker compose up -d
dotnet run --project backend/Tickets.Api --launch-profile http
npm --prefix frontend start
```

Öppna http://localhost:4200. Det finns ett testkonto per roll, alla med lösenordet `Password123!`:

| Roll | E-post |
| --- | --- |
| Användare | user@example.com |
| Handläggare | agent@example.com |
| Admin | admin@example.com |

## Tester

```bash
dotnet test backend
```
