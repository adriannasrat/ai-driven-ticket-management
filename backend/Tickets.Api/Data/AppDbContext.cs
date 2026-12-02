using Microsoft.EntityFrameworkCore;
using Tickets.Api.Tickets;

namespace Tickets.Api.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<Ticket> Tickets => Set<Ticket>();

    protected override void ConfigureConventions(ModelConfigurationBuilder builder)
    {
        // Spara enums som text i databasen så att de går att läsa direkt i SQL.
        builder.Properties<Enum>().HaveConversion<string>();
    }
}
