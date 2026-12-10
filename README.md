# AI-driven ärendehantering

Ett system för felanmälan i fastigheter. Användare skickar in ärenden och handläggare hanterar dem.

## Teknik

- **Backend:** ASP.NET Core 10 (minimal API), Entity Framework Core, PostgreSQL
- **Frontend:** Angular, TypeScript, Tailwind CSS
- **AI:** Google Gemini (gratisnivån) föreslår kategori och prioritet för nya ärenden. Handläggaren godkänner eller ändrar förslaget.
- **RAG:** Handläggaren kan be om ett svarsförslag. Ärendet görs om till en vektor med Gemini, pgvector hittar de mest liknande artiklarna i kunskapsbasen och Gemini skriver ett svar utifrån dem. Artiklarna som svaret bygger på visas som källor.
- **Dashboard:** Handläggare ser antal ärenden per status och kategori, svarstider och hur ofta AI:ns förslag stod sig vid granskning. Lokalt fylls databasen med påhittade demoärenden (inställningen `SeedDemoData`).
- **Tester:** xUnit-integrationstester mot en riktig PostgreSQL via Testcontainers

## Kom igång

Krav: .NET 10 SDK, Node.js och Docker. För AI-förslagen behövs en gratis API-nyckel från [Google AI Studio](https://aistudio.google.com). Utan nyckel fungerar allt utom förslagen. Spara nyckeln med user secrets, så hamnar den utanför repot:

```bash
dotnet user-secrets set GEMINI_API_KEY din-nyckel --project backend/Tickets.Api
```

Gratisnivån har en gräns för antal anrop per minut och per dag. Om gränsen nås skapas ärendet ändå, men utan AI-förslag. Google kan använda data som skickas via gratisnivån för att förbättra sina tjänster, så skicka inga riktiga personuppgifter.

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
