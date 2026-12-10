using System.Text.Json;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Pgvector;
using Tickets.Api.Ai;
using Tickets.Api.Auth;
using Tickets.Api.Knowledge;

namespace Tickets.Api.Data;

public static class Seed
{
    // Skapar databasen, rollerna, ett testkonto per roll och kunskapsbasen. Körs bara i utvecklingsläge.
    public static async Task RunAsync(IServiceProvider services)
    {
        using var scope = services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var roleManager = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole>>();
        var userManager = scope.ServiceProvider.GetRequiredService<UserManager<IdentityUser>>();

        await db.Database.MigrateAsync();

        foreach (var role in Roles.All)
        {
            if (!await roleManager.RoleExistsAsync(role))
                await roleManager.CreateAsync(new IdentityRole(role));
        }

        foreach (var role in Roles.All)
        {
            var email = $"{role.ToLower()}@example.com";
            if (await userManager.FindByEmailAsync(email) is not null) continue;

            var user = new IdentityUser { UserName = email, Email = email };
            await userManager.CreateAsync(user, "Password123!");
            await userManager.AddToRoleAsync(user, role);
        }

        await SeedKnowledgeBaseAsync(db, scope.ServiceProvider.GetRequiredService<IEmbedder>());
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