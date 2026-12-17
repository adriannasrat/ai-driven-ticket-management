using System.Text;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.HttpLogging;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Tickets.Api.Ai;
using Tickets.Api.Auth;
using Tickets.Api.Dashboard;
using Tickets.Api.Data;
using Tickets.Api.Knowledge;
using Tickets.Api.Tickets;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("Default"), npgsql => npgsql.UseVector()));

builder.Services.AddIdentityCore<IdentityUser>()
    .AddRoles<IdentityRole>()
    .AddEntityFrameworkStores<AppDbContext>();

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = false,
            ValidateAudience = false,
            IssuerSigningKey = new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(builder.Configuration["Jwt:Key"]!)),
        };
    });
builder.Services.AddAuthorization();

// API-nyckeln läses från GEMINI_API_KEY, till exempel via user secrets eller en miljövariabel.
builder.Services.AddHttpClient<GeminiClient>();
builder.Services.AddScoped<IEmbedder>(services => services.GetRequiredService<GeminiClient>());
builder.Services.AddScoped<ITicketClassifier, GeminiTicketClassifier>();
builder.Services.AddScoped<KnowledgeSearch>();
builder.Services.AddScoped<IReplyWriter, GeminiReplyWriter>();

// En loggrad per anrop med metod, sökväg, statuskod och tid. Inga headers eller innehåll loggas.
builder.Services.AddHttpLogging(options =>
{
    options.LoggingFields = HttpLoggingFields.RequestMethod | HttpLoggingFields.RequestPath |
        HttpLoggingFields.ResponseStatusCode | HttpLoggingFields.Duration;
    options.CombineLogs = true;
});
builder.Services.AddHealthChecks().AddDbContextCheck<AppDbContext>();
builder.Services.AddValidation();
builder.Services.ConfigureHttpJsonOptions(options =>
    options.SerializerOptions.Converters.Add(new JsonStringEnumConverter()));

var app = builder.Build();

await Seed.RunAsync(app.Services);

// Inloggningssidan anropar /health flera gånger medan servern vaknar, så de anropen loggas inte för att inte dränka de andra loggraderna.
app.UseWhen(context => context.Request.Path != "/health", branch => branch.UseHttpLogging());

// I containern ligger Angular-appen i wwwroot. Okända sökvägar går till index.html så att Angulars routing fungerar.
app.UseDefaultFiles();
app.UseStaticFiles();
app.UseAuthentication();
app.UseAuthorization();

app.MapAuthEndpoints();
app.MapTicketEndpoints();
app.MapDashboardEndpoints();
app.MapHealthChecks("/health");
app.MapFallbackToFile("index.html");

app.Run();
