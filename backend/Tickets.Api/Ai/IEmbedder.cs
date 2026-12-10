namespace Tickets.Api.Ai;

// Gör om text till vektorer. Ett eget gränssnitt gör att testerna kan använda en falsk version.
public interface IEmbedder
{
    Task<float[]?> EmbedDocumentAsync(string title, string text);
    Task<float[]?> EmbedQueryAsync(string query);
}
