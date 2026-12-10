using Tickets.Api.Ai;
using Tickets.Api.Knowledge;

namespace Tickets.Tests;

// Svarar alltid med samma text och påstår att den använde den bästa artikeln plus ett id som inte finns.
public class FakeReplyWriter : IReplyWriter
{
    public const string Reply = "Stäng av vattnet och vänta på fastighetsjouren.";

    public Task<ReplySuggestion?> WriteAsync(string title, string description, List<KnowledgeArticle> articles) =>
        Task.FromResult<ReplySuggestion?>(new ReplySuggestion(Reply, [articles[0].Id, 9999]));
}
