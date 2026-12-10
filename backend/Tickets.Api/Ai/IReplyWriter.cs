using Tickets.Api.Knowledge;

namespace Tickets.Api.Ai;

// Svarsförslaget och vilka artiklar det bygger på, så att handläggaren kan se källorna.
public record ReplySuggestion(string Reply, List<int> UsedArticleIds);

public interface IReplyWriter
{
    // Returnerar null om AI:n inte kunde ge något förslag.
    Task<ReplySuggestion?> WriteAsync(string title, string description, List<KnowledgeArticle> articles);
}
