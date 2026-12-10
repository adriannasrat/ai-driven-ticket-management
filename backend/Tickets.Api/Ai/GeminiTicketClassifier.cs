using System.Text.Json.Nodes;
using Tickets.Api.Tickets;

namespace Tickets.Api.Ai;

public class GeminiTicketClassifier(GeminiClient gemini) : ITicketClassifier
{
    private const string Instructions = """
        Du klassificerar felanmälningar från hyresgäster i en fastighet.
        Välj den kategori som bäst beskriver felet och en prioritet:
        - Urgent: risk för skada på person eller fastighet just nu, till exempel vattenläcka eller ingen värme på vintern.
        - High: något viktigt fungerar inte, men det är ingen akut fara.
        - Medium: ett fel som påverkar vardagen men kan vänta några dagar.
        - Low: mindre fel eller önskemål.
        """;

    // JSON-schemat gör att svaret bara kan innehålla giltiga värden från våra enums.
    private static readonly JsonObject Schema = new()
    {
        ["type"] = "object",
        ["properties"] = new JsonObject
        {
            ["category"] = new JsonObject { ["type"] = "string", ["enum"] = ToJsonArray(Enum.GetNames<Category>()) },
            ["priority"] = new JsonObject { ["type"] = "string", ["enum"] = ToJsonArray(Enum.GetNames<Priority>()) },
        },
        ["required"] = new JsonArray("category", "priority"),
    };

    public async Task<Classification?> ClassifyAsync(string title, string description)
    {
        var result = await gemini.GenerateJsonAsync(Instructions, $"Rubrik: {title}\n\nBeskrivning: {description}", Schema);
        // Om svaret ändå skulle innehålla ett okänt värde blir det inget förslag, i stället för ett fel.
        if (Enum.TryParse<Category>(result?["category"]?.GetValue<string>(), out var category) &&
            Enum.TryParse<Priority>(result?["priority"]?.GetValue<string>(), out var priority))
            return new Classification(category, priority);

        return null;
    }

    private static JsonArray ToJsonArray(string[] values) => new(values.Select(v => (JsonNode)v).ToArray());
}
