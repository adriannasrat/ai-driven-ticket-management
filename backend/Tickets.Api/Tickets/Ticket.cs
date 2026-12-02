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
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public required string CreatedById { get; set; }
    public IdentityUser? CreatedBy { get; set; }
}
