using Microsoft.EntityFrameworkCore;
using Tickets.Api.Auth;
using Tickets.Api.Data;
using Tickets.Api.Tickets;

namespace Tickets.Api.Dashboard;

public record CountDto(string Key, int Count);

// Hur ofta AI:ns förslag stod sig när en handläggare granskade ärendet.
public record AiAccuracyDto(int Reviewed, int CategoryCorrect, int PriorityCorrect, int BothCorrect);

// Hur många svar som skickats, och hur många av dem som var AI:ns förslag utan ändringar.
public record ReplyStatsDto(int Sent, int FromAi, int FromAiUnchanged);

// Antal ärenden som kom in under veckan som börjar på måndagen WeekStart.
public record WeekCountDto(DateOnly WeekStart, int Count);

public record DashboardDto(
    int Total,
    int Open,
    int UrgentOpen,
    List<WeekCountDto> PerWeek,
    List<CountDto> ByStatus,
    List<CountDto> ByCategory,
    double? AverageResponseHours,
    double? MedianResponseHours,
    AiAccuracyDto AiAccuracy,
    ReplyStatsDto Replies);

public static class DashboardEndpoints
{
    private const int Weeks = 8;

    public static void MapDashboardEndpoints(this WebApplication app)
    {
        app.MapGet("/api/dashboard", async (AppDbContext db) =>
        {
            var tickets = await db.Tickets
                .Select(t => new { t.Status, t.Category, t.Priority, t.AiCategory, t.AiPriority, t.CreatedAt, t.ReviewedAt, t.Reply, t.AiReply })
                .ToListAsync();

            // Svarstid = tiden från att ärendet skapades tills en handläggare granskade det.
            var responseHours = tickets
                .Where(t => t.ReviewedAt != null)
                .Select(t => (t.ReviewedAt!.Value - t.CreatedAt).TotalHours)
                .Order()
                .ToList();

            var replied = tickets.Where(t => t.Reply != null).ToList();

            // Öppna ärenden är de som handläggarna fortfarande behöver göra något åt.
            var open = tickets.Where(t => t.Status is Status.New or Status.InProgress).ToList();

            // De senaste veckorna, även veckor utan ärenden, så att diagrammet inte hoppar över några.
            var thisWeek = StartOfWeek(DateTime.UtcNow);
            var perWeek = Enumerable.Range(0, Weeks)
                .Select(i => thisWeek.AddDays(-7 * (Weeks - 1 - i)))
                .Select(week => new WeekCountDto(week, tickets.Count(t => StartOfWeek(t.CreatedAt) == week)))
                .ToList();

            // Bara granskade ärenden med ett AI-förslag räknas, annars finns inget att jämföra med.
            var reviewedWithAi = tickets.Where(t => t.ReviewedAt != null && t.AiCategory != null).ToList();

            return new DashboardDto(
                tickets.Count,
                open.Count,
                open.Count(t => t.Priority == Priority.Urgent),
                perWeek,
                tickets.GroupBy(t => t.Status).Select(g => new CountDto(g.Key.ToString(), g.Count())).ToList(),
                tickets.GroupBy(t => t.Category).Select(g => new CountDto(g.Key.ToString(), g.Count())).ToList(),
                responseHours.Count > 0 ? responseHours.Average() : null,
                Median(responseHours),
                new AiAccuracyDto(
                    reviewedWithAi.Count,
                    reviewedWithAi.Count(t => t.AiCategory == t.Category),
                    reviewedWithAi.Count(t => t.AiPriority == t.Priority),
                    reviewedWithAi.Count(t => t.AiCategory == t.Category && t.AiPriority == t.Priority)),
                new ReplyStatsDto(
                    replied.Count,
                    replied.Count(t => t.AiReply != null),
                    replied.Count(t => t.AiReply != null && t.Reply!.Trim() == t.AiReply.Trim())));
        }).RequireAuthorization(policy => policy.RequireRole(Roles.Agent, Roles.Admin));
    }

    private static DateOnly StartOfWeek(DateTime time)
    {
        var date = DateOnly.FromDateTime(time);
        return date.AddDays(-(((int)date.DayOfWeek + 6) % 7));
    }

    // Medianen påverkas inte lika mycket som medelvärdet av enstaka ärenden som legat länge.
    private static double? Median(List<double> sorted) => sorted.Count switch
    {
        0 => null,
        var n when n % 2 == 1 => sorted[n / 2],
        var n => (sorted[n / 2 - 1] + sorted[n / 2]) / 2,
    };
}
