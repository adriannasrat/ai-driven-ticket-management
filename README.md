# AI-driven ärendehantering

Ett system för felanmälan i fastigheter. Användare skickar in ärenden och handläggare hanterar dem.

**Testa appen:** https://ai-driven-ticket-management.vercel.app (servern somnar när den inte används, och då visar inloggningssidan en nedräkning tills den är vaken)

## Teknik

- **Backend:** ASP.NET Core 10 (minimal API), Entity Framework Core, PostgreSQL
- **Frontend:** Angular, TypeScript, Tailwind CSS
- **AI:** Google Gemini (gratisnivån) föreslår kategori och prioritet för nya ärenden. Handläggaren godkänner eller ändrar förslaget.
- **RAG:** Handläggaren kan be om ett svarsförslag. Ärendet görs om till en vektor med Gemini, pgvector hittar de mest liknande artiklarna i kunskapsbasen och Gemini skriver ett svar utifrån dem. Artiklarna som svaret bygger på visas som källor. Förslaget hamnar i ett textfält, där handläggaren kan ändra det innan svaret skickas till användaren. Svaren samlas i användarens inkorg, där en siffra i menyn visar hur många som är olästa.
- **Dashboard:** Handläggare ser öppna och akuta ärenden, inkomna ärenden per vecka, ärenden per kategori, svarstider, hur ofta AI:ns förslag stod sig vid granskning och hur ofta AI:ns svarsförslag skickades utan ändringar. Lokalt fylls databasen med påhittade demoärenden (inställningen `SeedDemoData`).
- **Tester:** xUnit-integrationstester mot en riktig PostgreSQL via Testcontainers
- **Drift:** Angular på Vercel, API:et på MonsterASP.NET och databasen på Neon, allt på gratisnivåer. GitHub Actions kör testerna och publicerar API:et när de är gröna på `main`. En `Dockerfile` bygger hela appen som en enda container för den som vill köra den någon annanstans.

## Arkitektur

```
Angular ──HTTP/JSON──▶ ASP.NET Core API ──EF Core──▶ PostgreSQL + pgvector
                              │
                              └──HTTPS──▶ Gemini (klassificering, vektorer, svarsförslag)
```

Backend är uppdelad efter funktion i stället för efter lager: `Auth`, `Tickets`, `Ai`, `Knowledge`, `Dashboard` och `Data`. Varje mapp innehåller sina endpoints, modeller och tjänster.

## Arkitekturbeslut

- **Minimal API i stället för controllers.** Varje funktion får en enda fil med sina endpoints, utan klasser som bara vidarebefordrar anrop.
- **pgvector i stället för en separat vektordatabas.** Ärenden och kunskapsartiklar ligger i samma PostgreSQL. Det blir en tjänst mindre att driva, och vektorsökningen testas med samma Testcontainers-databas som resten.
- **AI:n föreslår, människan bestämmer.** AI:ns kategori och prioritet sparas separat från handläggarens beslut. Det gör att dashboarden kan mäta hur ofta AI:n hade rätt.
- **AI-fel stoppar aldrig flödet.** Alla anrop till Gemini går via `GeminiClient`, som returnerar `null` vid fel eller när gratisgränsen är nådd. Ärenden skapas ändå, och svarsförslag ger ett tydligt felmeddelande (HTTP 503).
- **Källorna styrs av backend.** Gemini får bara skriva svar utifrån de artiklar som vektorsökningen hittade. Bara de artiklarna kan visas som källor, även om modellen hittar på ett id.
- **Gränssnitt för AI-tjänsterna.** `ITicketClassifier`, `IEmbedder` och `IReplyWriter` byts mot förutsägbara fejkversioner i testerna, så att de körs utan nätverk och utan API-nyckel.
- **Sidan och API:et ligger på olika tjänster.** Gratisservrar somnar när de inte används. Angular-appen ligger därför på Vercel och öppnas direkt, medan den väcker API:et i bakgrunden. Vercel skickar vidare `/api` till API:et, så webbläsaren ser bara en adress och ingen CORS behövs.
- **Allt ska vara gratis.** Gemini, Neon, Vercel och MonsterASP.NET används på gratisnivåer utan betalkort. Hellre att en tjänst slutar svara tills nästa månad än att något kostar pengar.

## Tillgänglighet

Gränssnittet är genomgånget mot WCAG 2.1 nivå AA. Det har etiketter på alla formulärfält, en egen sidtitel per sida, en länk för att hoppa till innehållet, en tydlig fokusmarkering och fokus som flyttas till innehållet vid sidbyte. Status- och felmeddelanden läses upp av skärmläsare, och dashboardens diagram är riktiga tabeller som kan läsas utan att se staplarna.

## Loggning

Varje anrop loggas med metod, sökväg, statuskod och tid. Anrop till Gemini loggas med svarstid och statuskod. I produktion skrivs loggarna som JSON. `/health` visar om appen och databasen svarar.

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
