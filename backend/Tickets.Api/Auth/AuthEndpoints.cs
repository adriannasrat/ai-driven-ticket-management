using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.AspNetCore.Identity;
using Microsoft.IdentityModel.Tokens;

namespace Tickets.Api.Auth;

public record LoginRequest(string Email, string Password);

public record LoginResponse(string Token, string Email, IList<string> Roles);

public static class AuthEndpoints
{
    public static void MapAuthEndpoints(this WebApplication app)
    {
        app.MapPost("/api/auth/login", async (LoginRequest request, UserManager<IdentityUser> users, IConfiguration config) =>
        {
            var user = await users.FindByEmailAsync(request.Email);
            if (user is null || !await users.CheckPasswordAsync(user, request.Password))
                return Results.Unauthorized();

            var roles = await users.GetRolesAsync(user);
            var token = CreateToken(user, roles, config["Jwt:Key"]!);
            return Results.Ok(new LoginResponse(token, user.Email!, roles));
        });
    }

    private static string CreateToken(IdentityUser user, IList<string> roles, string key)
    {
        var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, user.Id),
            new(ClaimTypes.Email, user.Email!),
        };
        claims.AddRange(roles.Select(role => new Claim(ClaimTypes.Role, role)));

        var credentials = new SigningCredentials(
            new SymmetricSecurityKey(Encoding.UTF8.GetBytes(key)), SecurityAlgorithms.HmacSha256);

        var token = new JwtSecurityToken(
            claims: claims,
            expires: DateTime.UtcNow.AddHours(8),
            signingCredentials: credentials);

        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}
