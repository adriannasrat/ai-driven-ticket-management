using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Pgvector;
using Tickets.Api.Ai;
using Tickets.Api.Auth;
using Tickets.Api.Knowledge;
using Tickets.Api.Tickets;

namespace Tickets.Api.Data;

public static class Seed
{
    // Uppdaterar databasen och skapar rollerna och kunskapsbasen. Testkonton och demoärenden
    // skapas bara när inställningarna SeedTestAccounts och SeedDemoData är påslagna.
    public static async Task RunAsync(IServiceProvider services)
    {
        using var scope = services.CreateScope();
        var config = scope.ServiceProvider.GetRequiredService<IConfiguration>();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var roleManager = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole>>();
        var userManager = scope.ServiceProvider.GetRequiredService<UserManager<IdentityUser>>();

        await db.Database.MigrateAsync();

        foreach (var role in Roles.All)
        {
            if (!await roleManager.RoleExistsAsync(role))
                await roleManager.CreateAsync(new IdentityRole(role));
        }

        foreach (var role in Roles.All.Where(_ => config.GetValue<bool>("SeedTestAccounts")))
        {
            var email = $"{role.ToLower()}@example.com";
            if (await userManager.FindByEmailAsync(email) is not null) continue;

            var user = new IdentityUser { UserName = email, Email = email };
            await userManager.CreateAsync(user, "Password123!");
            await userManager.AddToRoleAsync(user, role);
        }

        await SeedKnowledgeBaseAsync(db, scope.ServiceProvider.GetRequiredService<IEmbedder>());

        if (config.GetValue<bool>("SeedDemoData"))
            await SeedDemoTicketsAsync(db, await userManager.FindByEmailAsync("user@example.com"));
    }

    private record DemoTicket(
        string Title, string Description, Category Category, Priority Priority,
        Category AiCategory, Priority AiPriority, Status Status, int DaysAgo, double? ReviewedAfterHours);

    // Påhittade ärenden så att dashboarden har något att visa när man utvecklar lokalt.
    private static async Task SeedDemoTicketsAsync(AppDbContext db, IdentityUser? user)
    {
        var path = Path.Combine(AppContext.BaseDirectory, "Data", "demo-tickets.json");
        var options = new JsonSerializerOptions(JsonSerializerOptions.Web) { Converters = { new JsonStringEnumConverter() } };
        var demo = JsonSerializer.Deserialize<List<DemoTicket>>(await File.ReadAllTextAsync(path), options)!;
        if (user is null || await db.Tickets.AnyAsync(t => t.Title == demo[0].Title)) return;

        foreach (var d in demo)
        {
            var createdAt = DateTime.UtcNow.AddDays(-d.DaysAgo);
            db.Tickets.Add(new Ticket
            {
                Title = d.Title,
                Description = d.Description,
                Category = d.Category,
                Priority = d.Priority,
                AiCategory = d.AiCategory,
                AiPriority = d.AiPriority,
                Status = d.Status,
                CreatedAt = createdAt,
                ReviewedAt = d.ReviewedAfterHours is { } hours ? createdAt.AddHours(hours) : null,
                CreatedById = user.Id,
            });
        }
        await db.SaveChangesAsync();
    }

    // Läser in kunskapsbasen och räknar ut vektorer för artiklar som saknar det.
    // Misslyckas ett anrop, till exempel för att gratisgränsen är nådd, görs ett nytt försök nästa gång appen startar.
    private static async Task SeedKnowledgeBaseAsync(AppDbContext db, IEmbedder embedder)
    {
        if (!await db.KnowledgeArticles.AnyAsync())
        {
            var path = Path.Combine(AppContext.BaseDirectory, "Knowledge", "articles.json");
            var articles = JsonSerializer.Deserialize<List<KnowledgeArticle>>(
                await File.ReadAllTextAsync(path), JsonSerializerOptions.Web)!;
            db.KnowledgeArticles.AddRange(articles);
            await db.SaveChangesAsync();
        }

        foreach (var article in await db.KnowledgeArticles.Where(a => a.Embedding == null).ToListAsync())
        {
            if (await embedder.EmbedDocumentAsync(article.Title, article.Content) is { } values)
                article.Embedding = new Vector(values);
        }
        await db.SaveChangesAsync();
    }
}