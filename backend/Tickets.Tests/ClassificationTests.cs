using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Tickets.Api.Ai;
using Tickets.Api.Auth;
using Tickets.Api.Tickets;

namespace Tickets.Tests;

public class ClassificationTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter() },
    };

    private async Task<HttpClient> LoginAsAgent()
    {
        var client = factory.CreateClient();
        var response = await client.PostAsJsonAsync("/api/auth/login",
            new LoginRequest($"{Roles.Agent.ToLower()}@example.com", "Password123!"));
        var login = await response.Content.ReadFromJsonAsync<LoginResponse>();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", login!.Token);
        return client;
    }

    private static async Task<TicketDto> CreateAndGet(HttpClient client)
    {
        var response = await client.PostAsJsonAsync("/api/tickets",
            new CreateTicketRequest("Det droppar från taket", "Vatten i badrummet"));
        var id = await response.Content.ReadFromJsonAsync<int>();
        return (await client.GetFromJsonAsync<TicketDto>($"/api/tickets/{id}", Json))!;
    }

    [Fact]
    public async Task New_ticket_gets_the_ai_suggestion()
    {
        factory.Classifier.Next = new Classification(Category.Plumbing, Priority.Urgent);
        var agent = await LoginAsAgent();

        var ticket = await CreateAndGet(agent);

        Assert.Equal(Category.Plumbing, ticket.Category);
        Assert.Equal(Priority.Urgent, ticket.Priority);
        Assert.Equal(Category.Plumbing, ticket.AiCategory);
        Assert.Equal(Priority.Urgent, ticket.AiPriority);
        Assert.Null(ticket.ReviewedAt);
    }

    [Fact]
    public async Task Ticket_is_created_even_without_an_ai_suggestion()
    {
        factory.Classifier.Next = null;
        var agent = await LoginAsAgent();

        var ticket = await CreateAndGet(agent);

        Assert.Equal(Category.Other, ticket.Category);
        Assert.Null(ticket.AiCategory);
    }

    [Fact]
    public async Task Agent_change_keeps_the_original_ai_suggestion()
    {
        factory.Classifier.Next = new Classification(Category.Plumbing, Priority.Urgent);
        var agent = await LoginAsAgent();
        var ticket = await CreateAndGet(agent);

        await agent.PutAsJsonAsync($"/api/tickets/{ticket.Id}",
            new UpdateTicketRequest(Category.Heating, Priority.High, Status.InProgress), Json);
        var reviewed = await agent.GetFromJsonAsync<TicketDto>($"/api/tickets/{ticket.Id}", Json);

        Assert.Equal(Category.Heating, reviewed!.Category);
        Assert.Equal(Category.Plumbing, reviewed.AiCategory);
        Assert.NotNull(reviewed.ReviewedAt);
    }
}
