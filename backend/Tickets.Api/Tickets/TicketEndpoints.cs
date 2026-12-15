using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using Tickets.Api.Ai;
using Tickets.Api.Auth;
using Tickets.Api.Data;
using Tickets.Api.Knowledge;

namespace Tickets.Api.Tickets;

public record CreateTicketRequest(
    [Required, MaxLength(200)] string Title,
    [Required, MaxLength(4000)] string Description);

public record UpdateTicketRequest(Category Category, Priority Priority, Status Status);

public record SendReplyRequest([Required, MaxLength(4000)] string Text);

public record TicketDto(
    int Id, string Title, string Description,
    Category Category, Priority Priority, Status Status,
    DateTime CreatedAt, string CreatedBy,
    Category? AiCategory, Priority? AiPriority, DateTime? ReviewedAt,
    string? Reply, DateTime? RepliedAt, bool HasUnreadReply);

public record SourceDto(int Id, string Title, string Content);

public record SuggestedReplyDto(string Reply, List<SourceDto> Sources);

public static class TicketEndpoints
{
    public static void MapTicketEndpoints(this WebApplication app)
    {
        var group = app.MapGroup("/api/tickets").RequireAuthorization();

        group.MapPost("/", async (
            CreateTicketRequest request, ClaimsPrincipal user, AppDbContext db, ITicketClassifier classifier) =>
        {
            var ticket = new Ticket
            {
                Title = request.Title,
                Description = request.Description,
                CreatedById = user.FindFirstValue(ClaimTypes.NameIdentifier)!,
            };

            // AI:ns förslag används som startvärde. Handläggaren kan ändra det senare.
            if (await classifier.ClassifyAsync(request.Title, request.Description) is { } suggestion)
            {
                ticket.Category = suggestion.Category;
                ticket.Priority = suggestion.Priority;
                ticket.AiCategory = suggestion.Category;
                ticket.AiPriority = suggestion.Priority;
            }
            db.Tickets.Add(ticket);
            await db.SaveChangesAsync();
            return Results.Created($"/api/tickets/{ticket.Id}", ticket.Id);
        });

        group.MapGet("/", async (
            ClaimsPrincipal user, AppDbContext db,
            Status? status, Category? category, Priority? priority, string? search) =>
        {
            var query = VisibleTickets(user, db);

            if (status is not null) query = query.Where(t => t.Status == status);
            if (category is not null) query = query.Where(t => t.Category == category);
            if (priority is not null) query = query.Where(t => t.Priority == priority);
            if (!string.IsNullOrWhiteSpace(search))
                query = query.Where(t => EF.Functions.ILike(t.Title, $"%{search}%"));

            return await query
                .OrderByDescending(t => t.CreatedAt)
                .Select(t => ToDto(t))
                .ToListAsync();
        });

        group.MapGet("/{id:int}", async (int id, ClaimsPrincipal user, AppDbContext db) =>
        {
            var ticket = await VisibleTickets(user, db).FirstOrDefaultAsync(t => t.Id == id);
            return ticket is null ? Results.NotFound() : Results.Ok(ToDto(ticket));
        });

        group.MapPut("/{id:int}", async (int id, UpdateTicketRequest request, AppDbContext db) =>
        {
            var ticket = await db.Tickets.FindAsync(id);
            if (ticket is null) return Results.NotFound();

            ticket.Category = request.Category;
            ticket.Priority = request.Priority;
            ticket.Status = request.Status;
            ticket.ReviewedAt ??= DateTime.UtcNow;
            await db.SaveChangesAsync();
            return Results.NoContent();
        }).RequireAuthorization(policy => policy.RequireRole(Roles.Agent, Roles.Admin));

        // Handläggaren skickar ett svar till användaren, ofta utgående från AI:ns förslag.
        group.MapPost("/{id:int}/reply", async (int id, SendReplyRequest request, AppDbContext db) =>
        {
            var ticket = await db.Tickets.FindAsync(id);
            if (ticket is null) return Results.NotFound();

            ticket.Reply = request.Text;
            ticket.RepliedAt = DateTime.UtcNow;
            ticket.ReplySeenAt = null;
            await db.SaveChangesAsync();
            return Results.NoContent();
        }).RequireAuthorization(policy => policy.RequireRole(Roles.Agent, Roles.Admin));

        // Användaren markerar svaret som läst genom att öppna sitt ärende. Handläggare påverkar inte markeringen.
        group.MapPost("/{id:int}/reply/seen", async (int id, ClaimsPrincipal user, AppDbContext db) =>
        {
            var userId = user.FindFirstValue(ClaimTypes.NameIdentifier);
            var ticket = await db.Tickets.FirstOrDefaultAsync(t => t.Id == id && t.CreatedById == userId);
            if (ticket is null) return Results.NotFound();

            ticket.ReplySeenAt ??= DateTime.UtcNow;
            await db.SaveChangesAsync();
            return Results.NoContent();
        });

        // RAG: hitta relevanta artiklar, låt AI:n skriva ett svar utifrån dem och visa vilka artiklar som användes.
        group.MapPost("/{id:int}/suggested-reply", async (
            int id, AppDbContext db, KnowledgeSearch search, IReplyWriter writer) =>
        {
            var ticket = await db.Tickets.FindAsync(id);
            if (ticket is null) return Results.NotFound();

            var articles = await search.FindRelevantAsync($"{ticket.Title}\n{ticket.Description}");
            var suggestion = articles is null ? null : await writer.WriteAsync(ticket.Title, ticket.Description, articles);
            if (suggestion is null)
                return Results.Problem("AI:n kunde inte ge något svarsförslag just nu.", statusCode: 503);

            ticket.AiReply = suggestion.Reply;
            await db.SaveChangesAsync();

            // Bara artiklar som faktiskt hämtades räknas som källor, även om AI:n skulle ange något annat id.
            var sources = articles!
                .Where(a => suggestion.UsedArticleIds.Contains(a.Id))
                .Select(a => new SourceDto(a.Id, a.Title, a.Content))
                .ToList();
            return Results.Ok(new SuggestedReplyDto(suggestion.Reply, sources));
        }).RequireAuthorization(policy => policy.RequireRole(Roles.Agent, Roles.Admin));
    }

    // Vanliga användare ser bara sina egna ärenden. Handläggare och admin ser alla.
    private static IQueryable<Ticket> VisibleTickets(ClaimsPrincipal user, AppDbContext db)
    {
        var tickets = db.Tickets.Include(t => t.CreatedBy).AsQueryable();
        if (user.IsInRole(Roles.Agent) || user.IsInRole(Roles.Admin))
            return tickets;

        var userId = user.FindFirstValue(ClaimTypes.NameIdentifier);
        return tickets.Where(t => t.CreatedById == userId);
    }

    private static TicketDto ToDto(Ticket t) => new(
        t.Id, t.Title, t.Description, t.Category, t.Priority, t.Status,
        t.CreatedAt, t.CreatedBy!.Email!,
        t.AiCategory, t.AiPriority, t.ReviewedAt,
        t.Reply, t.RepliedAt, t.Reply != null && t.ReplySeenAt == null);
}
