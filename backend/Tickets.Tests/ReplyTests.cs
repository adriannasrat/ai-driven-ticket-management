using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Tickets.Api.Auth;
using Tickets.Api.Tickets;

namespace Tickets.Tests;

public class ReplyTests(ApiFactory factory) : IClassFixture<ApiFactory>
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

    private static async Task<int> Create(HttpClient client)
    {
        var response = await client.PostAsJsonAsync("/api/tickets",
            new CreateTicketRequest("Kallt element", "Elementet i sovrummet är kallt."));
        return await response.Content.ReadFromJsonAsync<int>();
    }

    [Fact]
    public async Task User_sees_the_reply_from_the_agent()
    {
        var user = await LoginAs(Roles.User);
        var agent = await LoginAs(Roles.Agent);
        var id = await Create(user);

        await agent.PostAsJsonAsync($"/api/tickets/{id}/reply", new SendReplyRequest("Vi skickar en fastighetsskötare i morgon."));
        var ticket = await user.GetFromJsonAsync<TicketDto>($"/api/tickets/{id}", Json);

        Assert.Equal("Vi skickar en fastighetsskötare i morgon.", ticket!.Reply);
        Assert.NotNull(ticket.RepliedAt);
    }

    [Fact]
    public async Task Users_cannot_send_replies()
    {
        var user = await LoginAs(Roles.User);
        var id = await Create(user);

        var response = await user.PostAsJsonAsync($"/api/tickets/{id}/reply", new SendReplyRequest("Hej"));

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task Empty_replies_are_rejected()
    {
        var agent = await LoginAs(Roles.Agent);
        var id = await Create(agent);

        var response = await agent.PostAsJsonAsync($"/api/tickets/{id}/reply", new SendReplyRequest(""));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Reply_stays_unread_until_the_user_opens_it()
    {
        var user = await LoginAs(Roles.User);
        var agent = await LoginAs(Roles.Agent);
        var id = await Create(user);

        await agent.PostAsJsonAsync($"/api/tickets/{id}/reply", new SendReplyRequest("Vi kommer i morgon."));
        // Att handläggaren tittar på ärendet ska inte räknas som att användaren har läst svaret.
        await agent.PostAsync($"/api/tickets/{id}/reply/seen", null);
        var beforeOpening = await user.GetFromJsonAsync<TicketDto>($"/api/tickets/{id}", Json);

        await user.PostAsync($"/api/tickets/{id}/reply/seen", null);
        var afterOpening = await user.GetFromJsonAsync<TicketDto>($"/api/tickets/{id}", Json);

        await agent.PostAsJsonAsync($"/api/tickets/{id}/reply", new SendReplyRequest("Ny tid: på fredag."));
        var afterNewReply = await user.GetFromJsonAsync<TicketDto>($"/api/tickets/{id}", Json);

        Assert.True(beforeOpening!.HasUnreadReply);
        Assert.False(afterOpening!.HasUnreadReply);
        Assert.True(afterNewReply!.HasUnreadReply);
    }
}
