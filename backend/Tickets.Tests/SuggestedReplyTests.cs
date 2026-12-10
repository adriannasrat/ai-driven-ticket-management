using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using Tickets.Api.Auth;
using Tickets.Api.Tickets;

namespace Tickets.Tests;

public class SuggestedReplyTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private async Task<HttpClient> LoginAs(string role)
    {
        var client = factory.CreateClient();
        var response = await client.PostAsJsonAsync("/api/auth/login",
            new LoginRequest($"{role.ToLower()}@example.com", "Password123!"));
        var login = await response.Content.ReadFromJsonAsync<LoginResponse>();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", login!.Token);
        return client;
    }

    private static async Task<int> CreateLeakTicket(HttpClient client)
    {
        var response = await client.PostAsJsonAsync("/api/tickets",
            new CreateTicketRequest("Läcka i badrummet", "Det rinner vatten från taket."));
        return await response.Content.ReadFromJsonAsync<int>();
    }

    [Fact]
    public async Task Reply_is_based_on_the_most_relevant_article()
    {
        factory.Embedder.Fail = false;
        var agent = await LoginAs(Roles.Agent);
        var id = await CreateLeakTicket(agent);

        var response = await agent.PostAsync($"/api/tickets/{id}/suggested-reply", null);
        var suggestion = await response.Content.ReadFromJsonAsync<SuggestedReplyDto>();

        Assert.Equal(FakeReplyWriter.Reply, suggestion!.Reply);
        // Id 9999 hämtades aldrig från kunskapsbasen och ska därför inte visas som källa.
        var source = Assert.Single(suggestion.Sources);
        Assert.Equal("Vattenläcka eller droppande tak", source.Title);
    }

    [Fact]
    public async Task Users_cannot_request_suggested_replies()
    {
        var user = await LoginAs(Roles.User);
        var id = await CreateLeakTicket(user);

        var response = await user.PostAsync($"/api/tickets/{id}/suggested-reply", null);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task Returns_503_when_the_ai_is_unavailable()
    {
        var agent = await LoginAs(Roles.Agent);
        var id = await CreateLeakTicket(agent);
        factory.Embedder.Fail = true;

        var response = await agent.PostAsync($"/api/tickets/{id}/suggested-reply", null);
        factory.Embedder.Fail = false;

        Assert.Equal(HttpStatusCode.ServiceUnavailable, response.StatusCode);
    }
}
