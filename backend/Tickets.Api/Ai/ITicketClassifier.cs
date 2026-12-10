using Tickets.Api.Tickets;

namespace Tickets.Api.Ai;

public record Classification(Category Category, Priority Priority);

public interface ITicketClassifier
{
    // Returnerar null om AI:n inte kunde ge ett förslag. Ärendet skapas ändå.
    Task<Classification?> ClassifyAsync(string title, string description);
}
