# Manus för demovideon (cirka 3 minuter)

Spela in skärmen med appen igång lokalt (`SeedDemoData` är påslagen i utvecklingsläge). Använd bara påhittade ärenden.

| Tid | Visa | Säg |
| --- | --- | --- |
| 0:00 | Startsidan | Ett system för felanmälan i fastigheter, där AI hjälper handläggarna att sortera och besvara ärenden. |
| 0:15 | Logga in som user@example.com, skapa ärendet "Det droppar från taket i badrummet" | Hyresgästen skriver med egna ord. Ingen kategori eller prioritet behöver väljas. |
| 0:40 | Logga in som agent@example.com, öppna ärendet | Gemini har redan föreslagit kategori VVS och prioritet Akut. Förslaget sparas separat från handläggarens beslut. |
| 1:05 | Ändra eller godkänn förslaget, klicka Spara | Människan bestämmer alltid. Granskningen sparas och används i statistiken. |
| 1:20 | Klicka "Föreslå svar", fäll ut en källa | Ärendet görs om till en vektor, pgvector hittar de mest liknande artiklarna och Gemini skriver ett svar som bara bygger på dem. Källorna visas, så att handläggaren kan kontrollera svaret. |
| 2:00 | Klicka Översikt | Dashboarden visar ärenden per status och kategori, svarstider och hur ofta AI:n hade rätt. |
| 2:25 | Tryck Tab några gånger | Allt går att använda med tangentbord, och diagrammen är tabeller som skärmläsare kan läsa. |
| 2:40 | Visa GitHub Actions och README | Integrationstester mot riktig PostgreSQL, en Docker-image och driftsättning helt utan kostnad. |
