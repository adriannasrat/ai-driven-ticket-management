using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Tickets.Api.Ai;
using Tickets.Api.Auth;
using Tickets.Api.Dashboard;
using Tickets.Api.Tickets;

namespace Tickets.Tests;

// Egen databas för den här klassen, så att antalen inte påverkas av andra tester.
public class DashboardTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter() },
    };

    private async Task<HttpClient> LoginAs(string role)
    {
        var client = factory.CreateClient();
        var response = await client.PostAsJsonAsync("/api/auth/login",
            new LoginRequest($"{role.ToLower()}@example.com", "Password123!"));
        var login = await response.Content.ReadFromJsonAsync<LoginResponse>();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", login!.Token);
        return client;
    }

    private static async Task<int> Create(HttpClient client, string title)
    {
        var response = await client.PostAsJsonAsync("/api/tickets", new CreateTicketRequest(title, "Beskrivning"));
        return await response.Content.ReadFromJsonAsync<int>();
    }

    [Fact]
    public async Task Dashboard_counts_how_often_the_ai_was_right()
    {
        factory.Classifier.Next = new Classification(Category.Plumbing, Priority.Urgent);
        var agent = await LoginAs(Roles.Agent);
        var approved = await Create(agent, "Läcka under diskbänken");
        var changed = await Create(agent, "Kallt i lägenheten");

        // Det första förslaget godkänns som det är, det andra får en annan kategori.
        await agent.PutAsJsonAsync($"/api/tickets/{approved}",
            new UpdateTicketRequest(Category.Plumbing, Priority.Urgent, Status.InProgress), Json);
        await agent.PutAsJsonAsync($"/api/tickets/{changed}",
            new UpdateTicketRequest(Category.Heating, Priority.Urgent, Status.InProgress), Json);

        var dashboard = await agent.GetFromJsonAsync<DashboardDto>("/api/dashboard", Json);

        Assert.Equal(2, dashboard!.Total);
        Assert.Equal(new AiAccuracyDto(Reviewed: 2, CategoryCorrect: 1, PriorityCorrect: 2, BothCorrect: 1), dashboard.AiAccuracy);
        Assert.Contains(new CountDto("Heating", 1), dashboard.ByCategory);
        Assert.Contains(new CountDto("InProgress", 2), dashboard.ByStatus);
        Assert.NotNull(dashboard.MedianResponseHours);
        Assert.Equal(2, dashboard.Open);
        Assert.Equal(2, dashboard.UrgentOpen);
        // Åtta veckor där den senaste innehåller de två ärendena som just skapades.
        Assert.Equal(8, dashboard.PerWeek.Count);
        Assert.Equal(2, dashboard.PerWeek[^1].Count);
        Assert.Equal(DayOfWeek.Monday, dashboard.PerWeek[^1].WeekStart.DayOfWeek);
    }

    [Fact]
    public async Task Users_cannot_see_the_dashboard()
    {
        var user = await LoginAs(Roles.User);

        var response = await user.GetAsync("/api/dashboard");

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }
}
