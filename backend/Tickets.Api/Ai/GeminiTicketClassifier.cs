using System.Text.Json;
using System.Text.Json.Nodes;
using Tickets.Api.Tickets;

namespace Tickets.Api.Ai;

// Anropar Googles Gemini API (Interactions API) direkt över HTTP.
public class GeminiTicketClassifier(HttpClient http, IConfiguration config, ILogger<GeminiTicketClassifier> logger)
    : ITicketClassifier
{
    private const string Url = "https://generativelanguage.googleapis.com/v1beta/interactions";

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
        var apiKey = config["GEMINI_API_KEY"];
        if (string.IsNullOrEmpty(apiKey)) return null;

        var body = new JsonObject
        {
            ["model"] = "gemini-3.5-flash-lite",
            ["system_instruction"] = Instructions,
            ["input"] = $"Rubrik: {title}\n\nBeskrivning: {description}",
            ["store"] = false,
            ["response_format"] = new JsonObject
            {
                ["type"] = "text",
                ["mime_type"] = "application/json",
                ["schema"] = Schema.DeepClone(),
            },
        };

        using var request = new HttpRequestMessage(HttpMethod.Post, Url) { Content = JsonContent.Create(body) };
        request.Headers.Add("x-goog-api-key", apiKey);
        request.Headers.Add("Api-Revision", "2026-05-20");

        try
        {
            using var response = await http.SendAsync(request);

            // Gratisnivån har en gräns för antal anrop. Då svarar API:t med 429 och ärendet får inget förslag.
            if (!response.IsSuccessStatusCode)
            {
                logger.LogWarning("Gemini svarade {Status}: {Body}",
                    (int)response.StatusCode, await response.Content.ReadAsStringAsync());
                return null;
            }

            var result = await response.Content.ReadFromJsonAsync<JsonObject>();
            if (result?["status"]?.GetValue<string>() != "completed") return null;

            // Texten ligger i steps[] där type är "model_output", under content[] där type är "text".
            var json = result["steps"]!.AsArray()
                .Where(step => step?["type"]?.GetValue<string>() == "model_output")
                .SelectMany(step => step!["content"]!.AsArray())
                .LastOrDefault(item => item?["type"]?.GetValue<string>() == "text")?["text"]?.GetValue<string>();
            if (json is null) return null;

            using var doc = JsonDocument.Parse(json);
            return new Classification(
                Enum.Parse<Category>(doc.RootElement.GetProperty("category").GetString()!),
                Enum.Parse<Priority>(doc.RootElement.GetProperty("priority").GetString()!));
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Kunde inte klassificera ärendet");
            return null;
        }
    }

    private static JsonArray ToJsonArray(string[] values) => new(values.Select(v => (JsonNode)v).ToArray());
}
