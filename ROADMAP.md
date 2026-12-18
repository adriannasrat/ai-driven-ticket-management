# Roadmap

Projektet byggs i etapper. Varje etapp ska vara färdig och testad innan nästa påbörjas.

## Steg 1: Grundsystem

- [x] PostgreSQL i Docker
- [x] Backend med ASP.NET Core och Entity Framework
- [x] Inloggning med JWT och rollerna användare, handläggare och admin
- [x] Skapa ärenden och lista dem med filter
- [x] Handläggare kan ändra kategori, prioritet och status
- [x] Integrationstester mot riktig databas
- [x] Frontend med inloggning, ärendelista och formulär
- [x] CI i GitHub Actions

## Steg 2: AI-kategorisering

- [x] Spara AI:ns förslag på kategori och prioritet för varje ärende
- [x] Låt Gemini föreslå kategori och prioritet när ett ärende skapas
- [x] Handläggaren ser förslaget och godkänner eller ändrar det
- [x] Spara om handläggaren godkände eller ändrade förslaget
- [x] Tester som inte anropar det riktiga API:t

## Steg 3: Svarsförslag med RAG

- [x] Kunskapsbas med artiklar om vanliga fel
- [x] Vektorsökning med pgvector
- [x] Svarsförslag baserat på de mest relevanta artiklarna
- [x] Källhänvisning som visar vilka artiklar svaret bygger på
- [x] Handläggaren redigerar förslaget och skickar svaret till användaren
- [x] Inkorg där användaren ser nya svar från handläggare

## Steg 4: Dashboard

- [x] Antal ärenden per kategori och status
- [x] Inkomna ärenden per vecka och öppna ärenden att hantera
- [x] Svarstider
- [x] Hur ofta AI:ns förslag godkändes utan ändring
- [x] Hur ofta AI:ns svarsförslag skickades utan ändring

## Steg 5: Finputs

- [x] Driftsättning utan kostnad (Vercel, MonsterASP.NET och Neon)
- [x] Genomgång av tillgänglighet (WCAG)
- [x] Loggning och övervakning
- [x] README med arkitekturbeslut
- [ ] Kort demovideo
