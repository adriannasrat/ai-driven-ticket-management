using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Tickets.Api.Auth;

namespace Tickets.Api.Data;

public static class Seed
{
    // Skapar databasen, rollerna och ett testkonto per roll. Körs bara i utvecklingsläge.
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
    }
}
