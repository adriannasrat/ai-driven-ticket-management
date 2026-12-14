using System.Net.Http.Headers;
using System.Net.Http.Json;
using Tickets.Api.Auth;
using Tickets.Api.Dashboard;
using Tickets.Api.Tickets;

namespace Tickets.Tests;

// Egen klass och därmed egen databas, så att antalen inte påverkas av andra tester.
public class ReplyStatsTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    [Fact]
    public async Task Dashboard_counts_replies_sent_without_changing_the_ai_suggestion()
    {
        var agent = factory.CreateClient();
        var login = await (await agent.PostAsJsonAsync("/api/auth/login",
            new LoginRequest("agent@example.com", "Password123!"))).Content.ReadFromJsonAsync<LoginResponse>();
        agent.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", login!.Token);

        async Task<int> CreateWithSuggestion()
        {
            var created = await agent.PostAsJsonAsync("/api/tickets", new CreateTicketRequest("Läcka i köket", "Det droppar."));
            var id = await created.Content.ReadFromJsonAsync<int>();
            await agent.PostAsync($"/api/tickets/{id}/suggested-reply", null);
            return id;
        }

        // Ett förslag skickas som det är, ett ändras och ett ärende besvaras helt utan förslag.
        await agent.PostAsJsonAsync($"/api/tickets/{await CreateWithSuggestion()}/reply", new SendReplyRequest(FakeReplyWriter.Reply));
        await agent.PostAsJsonAsync($"/api/tickets/{await CreateWithSuggestion()}/reply", new SendReplyRequest("Vi kommer i dag."));
        var created = await agent.PostAsJsonAsync("/api/tickets", new CreateTicketRequest("Fråga", "Hej"));
        await agent.PostAsJsonAsync($"/api/tickets/{await created.Content.ReadFromJsonAsync<int>()}/reply", new SendReplyRequest("Hej!"));

        var dashboard = await agent.GetFromJsonAsync<DashboardDto>("/api/dashboard");

        Assert.Equal(new ReplyStatsDto(Sent: 3, FromAi: 2, FromAiUnchanged: 1), dashboard!.Replies);
    }
}
