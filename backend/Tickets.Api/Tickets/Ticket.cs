using Microsoft.AspNetCore.Identity;

namespace Tickets.Api.Tickets;

public enum Category { Plumbing, Electrical, Heating, Ventilation, Locks, Other }

public enum Priority { Low, Medium, High, Urgent }

public enum Status { New, InProgress, Resolved, Closed }

public class Ticket
{
    public int Id { get; set; }
    public required string Title { get; set; }
    public required string Description { get; set; }
    public Category Category { get; set; } = Category.Other;
    public Priority Priority { get; set; } = Priority.Medium;
    public Status Status { get; set; } = Status.New;

    // AI:ns förslag sparas separat så att man kan jämföra dem med handläggarens beslut.
    public Category? AiCategory { get; set; }
    public Priority? AiPriority { get; set; }

    // Sätts när en handläggare har granskat ärendet, alltså godkänt eller ändrat AI:ns förslag.
    public DateTime? ReviewedAt { get; set; }

    // Svaret som handläggaren skickade till användaren, och AI:ns senaste förslag att jämföra med.
    public string? Reply { get; set; }
    public string? AiReply { get; set; }
    public DateTime? RepliedAt { get; set; }

    // Sätts när användaren har öppnat ärendet efter ett nytt svar, så att olästa svar kan markeras.
    public DateTime? ReplySeenAt { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public required string CreatedById { get; set; }
    public IdentityUser? CreatedBy { get; set; }
}
