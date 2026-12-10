using Tickets.Api.Ai;

namespace Tickets.Tests;

// Enkel falsk vektor: texter som nämner "läcka" pekar åt ett håll, allt annat åt ett annat.
// Då kan testerna kontrollera att sökningen hittar rätt artikel utan att anropa Gemini.
public class FakeEmbedder : IEmbedder
{
    public bool Fail { get; set; }

    public Task<float[]?> EmbedDocumentAsync(string title, string text) => Embed(title + " " + text);

    public Task<float[]?> EmbedQueryAsync(string query) => Embed(query);

    private Task<float[]?> Embed(string text)
    {
        if (Fail) return Task.FromResult<float[]?>(null);

        var vector = new float[GeminiClient.EmbeddingDimensions];
        vector[0] = text.Contains("läcka", StringComparison.OrdinalIgnoreCase) ? 1 : 0;
        vector[1] = 1;
        return Task.FromResult<float[]?>(vector);
    }
}
