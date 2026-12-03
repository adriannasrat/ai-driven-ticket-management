using Tickets.Api.Ai;
using Tickets.Api.Tickets;

namespace Tickets.Tests;

// Ersätter Claude i testerna så att de går snabbt, kostar inget och alltid ger samma svar.
public class FakeClassifier : ITicketClassifier
{
    public Classification? Next { get; set; } = new(Category.Plumbing, Priority.Urgent);

    public Task<Classification?> ClassifyAsync(string title, string description) => Task.FromResult(Next);
}
