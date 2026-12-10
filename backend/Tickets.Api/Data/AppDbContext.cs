using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using Tickets.Api.Knowledge;
using Tickets.Api.Tickets;

namespace Tickets.Api.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : IdentityDbContext<IdentityUser>(options)
{
    public DbSet<Ticket> Tickets => Set<Ticket>();
    public DbSet<KnowledgeArticle> KnowledgeArticles => Set<KnowledgeArticle>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);
        builder.HasPostgresExtension("vector");
    }

    protected override void ConfigureConventions(ModelConfigurationBuilder builder)
    {
        // Spara enums som text i databasen så att de går att läsa direkt i SQL.
        builder.Properties<Enum>().HaveConversion<string>();
    }
}
