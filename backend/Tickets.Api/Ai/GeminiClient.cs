using System.Text.Json.Nodes;

namespace Tickets.Api.Ai;

// Samlar alla anrop till Googles Gemini API (gratisnivån) på ett ställe.
// Båda metoderna returnerar null om anropet misslyckas, till exempel när gratisgränsen är nådd (HTTP 429).
public class GeminiClient(HttpClient http, IConfiguration config, ILogger<GeminiClient> logger) : IEmbedder
{
    private const string BaseUrl = "https://generativelanguage.googleapis.com/v1beta";
    public const int EmbeddingDimensions = 768;

    // Ber modellen svara med JSON som följer schemat.
    public async Task<JsonNode?> GenerateJsonAsync(string instructions, string input, JsonObject schema)
    {
        var body = new JsonObject
        {
            ["model"] = "gemini-3.5-flash-lite",
            ["system_instruction"] = instructions,
            ["input"] = input,
            ["store"] = false,
            ["response_format"] = new JsonObject
            {
                ["type"] = "text",
                ["mime_type"] = "application/json",
                ["schema"] = schema.DeepClone(),
            },
        };

        var result = await PostAsync("/interactions", body);
        if (result?["status"]?.GetValue<string>() != "completed") return null;

        // Texten ligger i steps[] där type är "model_output", under content[] där type är "text".
        var text = result["steps"]!.AsArray()
            .Where(step => step?["type"]?.GetValue<string>() == "model_output")
            .SelectMany(step => step!["content"]!.AsArray())
            .LastOrDefault(item => item?["type"]?.GetValue<string>() == "text")?["text"]?.GetValue<string>();

        return text is null ? null : JsonNode.Parse(text);
    }

    // gemini-embedding-2 vill ha olika format för dokument och sökfrågor, enligt Googles dokumentation.
    public Task<float[]?> EmbedDocumentAsync(string title, string text) => EmbedAsync($"title: {title} | text: {text}");

    public Task<float[]?> EmbedQueryAsync(string query) => EmbedAsync($"task: search result | query: {query}");

    // Gör om en text till en vektor, så att liknande texter hamnar nära varandra.
    private async Task<float[]?> EmbedAsync(string text)
    {
        var body = new JsonObject
        {
            ["content"] = new JsonObject { ["parts"] = new JsonArray(new JsonObject { ["text"] = text }) },
            ["embedContentConfig"] = new JsonObject { ["outputDimensionality"] = EmbeddingDimensions },
        };

        var result = await PostAsync("/models/gemini-embedding-2:embedContent", body);
        return result?["embedding"]?["values"]?.AsArray().Select(v => v!.GetValue<float>()).ToArray();
    }

    private async Task<JsonNode?> PostAsync(string path, JsonObject body)
    {
        var apiKey = config["GEMINI_API_KEY"];
        if (string.IsNullOrEmpty(apiKey)) return null;

        using var request = new HttpRequestMessage(HttpMethod.Post, BaseUrl + path) { Content = JsonContent.Create(body) };
        request.Headers.Add("x-goog-api-key", apiKey);
        request.Headers.Add("Api-Revision", "2026-05-20");

        var started = System.Diagnostics.Stopwatch.GetTimestamp();
        try
        {
            using var response = await http.SendAsync(request);
            logger.LogInformation("Gemini {Path} svarade {Status} efter {Milliseconds} ms",
                path, (int)response.StatusCode, (int)System.Diagnostics.Stopwatch.GetElapsedTime(started).TotalMilliseconds);
            if (!response.IsSuccessStatusCode)
            {
                logger.LogWarning("Gemini svarade {Status}: {Body}",
                    (int)response.StatusCode, await response.Content.ReadAsStringAsync());
                return null;
            }
            return await response.Content.ReadFromJsonAsync<JsonNode>();
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Anropet till Gemini misslyckades");
            return null;
        }
    }
}
