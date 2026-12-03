using System.Text;
using System.Text.Json.Serialization;
using Anthropic;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Tickets.Api.Ai;
using Tickets.Api.Auth;
using Tickets.Api.Data;
using Tickets.Api.Tickets;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("Default")));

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

// API-nyckeln läses från miljövariabeln ANTHROPIC_API_KEY.
builder.Services.AddSingleton<AnthropicClient>();
builder.Services.AddScoped<ITicketClassifier, ClaudeTicketClassifier>();

builder.Services.AddValidation();
builder.Services.ConfigureHttpJsonOptions(options =>
    options.SerializerOptions.Converters.Add(new JsonStringEnumConverter()));

var app = builder.Build();

if (app.Environment.IsDevelopment())
    await Seed.RunAsync(app.Services);

app.UseAuthentication();
app.UseAuthorization();

app.MapAuthEndpoints();
app.MapTicketEndpoints();

app.Run();
