using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Tickets.Api.Auth;
using Tickets.Api.Tickets;

namespace Tickets.Tests;

public class TicketTests(ApiFactory factory) : IClassFixture<ApiFactory>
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
    public async Task Listing_tickets_requires_login()
    {
        var response = await factory.CreateClient().GetAsync("/api/tickets");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task User_only_sees_own_tickets_but_agent_sees_all()
    {
        var user = await LoginAs(Roles.User);
        var agent = await LoginAs(Roles.Agent);
        var ownId = await Create(user, "Användarens ärende");
        var otherId = await Create(agent, "Någon annans ärende");

        var userTickets = await user.GetFromJsonAsync<List<TicketDto>>("/api/tickets", Json);
        var agentTickets = await agent.GetFromJsonAsync<List<TicketDto>>("/api/tickets", Json);

        Assert.Contains(userTickets!, t => t.Id == ownId);
        Assert.DoesNotContain(userTickets!, t => t.Id == otherId);
        Assert.Contains(agentTickets!, t => t.Id == ownId);
        Assert.Contains(agentTickets!, t => t.Id == otherId);
    }

    [Fact]
    public async Task Only_agents_can_update_tickets()
    {
        var user = await LoginAs(Roles.User);
        var agent = await LoginAs(Roles.Agent);
        var id = await Create(user, "Trasigt lås");
        var update = new UpdateTicketRequest(Category.Locks, Priority.High, Status.InProgress);

        var asUser = await user.PutAsJsonAsync($"/api/tickets/{id}", update, Json);
        var asAgent = await agent.PutAsJsonAsync($"/api/tickets/{id}", update, Json);

        Assert.Equal(HttpStatusCode.Forbidden, asUser.StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, asAgent.StatusCode);
    }

    [Fact]
    public async Task Tickets_can_be_filtered_by_status()
    {
        var agent = await LoginAs(Roles.Agent);
        var id = await Create(agent, "Ingen värme");
        await agent.PutAsJsonAsync($"/api/tickets/{id}",
            new UpdateTicketRequest(Category.Heating, Priority.Urgent, Status.Resolved), Json);

        var resolved = await agent.GetFromJsonAsync<List<TicketDto>>("/api/tickets?status=Resolved", Json);

        Assert.NotEmpty(resolved!);
        Assert.All(resolved!, t => Assert.Equal(Status.Resolved, t.Status));
    }
}
