using Microsoft.EntityFrameworkCore;
using Pgvector;
using Pgvector.EntityFrameworkCore;
using Tickets.Api.Ai;
using Tickets.Api.Data;

namespace Tickets.Api.Knowledge;

// Hittar de artiklar i kunskapsbasen som ligger närmast en fråga, mätt med cosinusavstånd mellan vektorerna.
public class KnowledgeSearch(AppDbContext db, IEmbedder embedder)
{
    // Returnerar null om frågan inte kunde göras om till en vektor.
    public async Task<List<KnowledgeArticle>?> FindRelevantAsync(string query, int count = 3)
    {
        if (await embedder.EmbedQueryAsync(query) is not { } values) return null;

        var vector = new Vector(values);
        return await db.KnowledgeArticles
            .Where(a => a.Embedding != null)
            .OrderBy(a => a.Embedding!.CosineDistance(vector))
            .Take(count)
            .ToListAsync();
    }
}
