using Microsoft.EntityFrameworkCore;
using Tickets.Api.Auth;
using Tickets.Api.Data;

namespace Tickets.Api.Dashboard;

public record CountDto(string Key, int Count);

// Hur ofta AI:ns förslag stod sig när en handläggare granskade ärendet.
public record AiAccuracyDto(int Reviewed, int CategoryCorrect, int PriorityCorrect, int BothCorrect);

public record DashboardDto(
    int Total,
    List<CountDto> ByStatus,
    List<CountDto> ByCategory,
    double? AverageResponseHours,
    double? MedianResponseHours,
    AiAccuracyDto AiAccuracy);

public static class DashboardEndpoints
{
    public static void MapDashboardEndpoints(this WebApplication app)
    {
        app.MapGet("/api/dashboard", async (AppDbContext db) =>
        {
            var tickets = await db.Tickets
                .Select(t => new { t.Status, t.Category, t.Priority, t.AiCategory, t.AiPriority, t.CreatedAt, t.ReviewedAt })
                .ToListAsync();

            // Svarstid = tiden från att ärendet skapades tills en handläggare granskade det.
            var responseHours = tickets
                .Where(t => t.ReviewedAt != null)
                .Select(t => (t.ReviewedAt!.Value - t.CreatedAt).TotalHours)
                .Order()
                .ToList();

            // Bara granskade ärenden med ett AI-förslag räknas, annars finns inget att jämföra med.
            var reviewedWithAi = tickets.Where(t => t.ReviewedAt != null && t.AiCategory != null).ToList();

            return new DashboardDto(
                tickets.Count,
                tickets.GroupBy(t => t.Status).Select(g => new CountDto(g.Key.ToString(), g.Count())).ToList(),
                tickets.GroupBy(t => t.Category).Select(g => new CountDto(g.Key.ToString(), g.Count())).ToList(),
                responseHours.Count > 0 ? responseHours.Average() : null,
                Median(responseHours),
                new AiAccuracyDto(
                    reviewedWithAi.Count,
                    reviewedWithAi.Count(t => t.AiCategory == t.Category),
                    reviewedWithAi.Count(t => t.AiPriority == t.Priority),
                    reviewedWithAi.Count(t => t.AiCategory == t.Category && t.AiPriority == t.Priority)));
        }).RequireAuthorization(policy => policy.RequireRole(Roles.Agent, Roles.Admin));
    }

    // Medianen påverkas inte lika mycket som medelvärdet av enstaka ärenden som legat länge.
    private static double? Median(List<double> sorted) => sorted.Count switch
    {
        0 => null,
        var n when n % 2 == 1 => sorted[n / 2],
        var n => (sorted[n / 2 - 1] + sorted[n / 2]) / 2,
    };
}
