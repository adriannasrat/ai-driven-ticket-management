using System.Text.Json;
using Anthropic;
using Anthropic.Models.Messages;
using Tickets.Api.Tickets;
using Category = Tickets.Api.Tickets.Category;

namespace Tickets.Api.Ai;

public record Classification(Category Category, Priority Priority);

public interface ITicketClassifier
{
    // Returnerar null om AI:n inte kunde ge ett förslag. Ärendet skapas ändå.
    Task<Classification?> ClassifyAsync(string title, string description);
}

public class ClaudeTicketClassifier(AnthropicClient client, ILogger<ClaudeTicketClassifier> logger) : ITicketClassifier
{
    private const string Instructions = """
        Du klassificerar felanmälningar från hyresgäster i en fastighet.
        Välj den kategori som bäst beskriver felet och en prioritet:
        - Urgent: risk för skada på person eller fastighet just nu, till exempel vattenläcka eller ingen värme på vintern.
        - High: något viktigt fungerar inte, men det är ingen akut fara.
        - Medium: ett fel som påverkar vardagen men kan vänta några dagar.
        - Low: mindre fel eller önskemål.
        """;

    // JSON-schemat tvingar svaret att bara innehålla giltiga värden från våra enums.
    private static readonly Dictionary<string, JsonElement> Schema = new()
    {
        ["type"] = JsonSerializer.SerializeToElement("object"),
        ["properties"] = JsonSerializer.SerializeToElement(new
        {
            category = new { type = "string", @enum = Enum.GetNames<Category>() },
            priority = new { type = "string", @enum = Enum.GetNames<Priority>() },
        }),
        ["required"] = JsonSerializer.SerializeToElement(new[] { "category", "priority" }),
        ["additionalProperties"] = JsonSerializer.SerializeToElement(false),
    };

    public async Task<Classification?> ClassifyAsync(string title, string description)
    {
        try
        {
            var response = await client.Messages.Create(new MessageCreateParams
            {
                Model = "claude-opus-5-5",
                MaxTokens = 4096,
                System = Instructions,
                OutputConfig = new OutputConfig
                {
                    Effort = Effort.Low,
                    Format = new JsonOutputFormat { Schema = Schema },
                },
                Messages = [new UserMessageParam { Content = $"Rubrik: {title}\n\nBeskrivning: {description}" }],
            });

            // Vid "refusal" eller "max_tokens" är svaret inte ett komplett förslag.
            if (response.StopReason != "end_turn") return null;

            var json = response.Content.Select(b => b.Value).OfType<TextBlock>().FirstOrDefault()?.Text;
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
}
