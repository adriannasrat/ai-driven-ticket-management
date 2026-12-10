using System.Text.Json.Nodes;
using Tickets.Api.Knowledge;

namespace Tickets.Api.Ai;

public class GeminiReplyWriter(GeminiClient gemini) : IReplyWriter
{
    private const string Instructions = """
        Du hjälper en handläggare att svara på felanmälningar från hyresgäster.
        Skriv ett kort, vänligt svar på svenska till hyresgästen.
        Använd bara information från artiklarna som skickas med. Hitta inte på egna råd.
        Om artiklarna inte täcker problemet, skriv att ärendet har tagits emot och att en handläggare återkommer.
        Ange id för de artiklar du faktiskt har använt i usedArticleIds.
        """;

    private static readonly JsonObject Schema = new()
    {
        ["type"] = "object",
        ["properties"] = new JsonObject
        {
            ["reply"] = new JsonObject { ["type"] = "string" },
            ["usedArticleIds"] = new JsonObject { ["type"] = "array", ["items"] = new JsonObject { ["type"] = "integer" } },
        },
        ["required"] = new JsonArray("reply", "usedArticleIds"),
    };

    public async Task<ReplySuggestion?> WriteAsync(string title, string description, List<KnowledgeArticle> articles)
    {
        var sources = string.Join("\n\n", articles.Select(a => $"Artikel id {a.Id}: {a.Title}\n{a.Content}"));
        var input = $"Artiklar:\n{sources}\n\nÄrende:\nRubrik: {title}\nBeskrivning: {description}";

        var result = await gemini.GenerateJsonAsync(Instructions, input, Schema);
        var reply = result?["reply"]?.GetValue<string>();
        if (string.IsNullOrWhiteSpace(reply)) return null;

        var usedIds = result!["usedArticleIds"]?.AsArray().Select(id => id!.GetValue<int>()).ToList() ?? [];
        return new ReplySuggestion(reply, usedIds);
    }
}
