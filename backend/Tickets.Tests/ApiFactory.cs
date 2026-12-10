using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Tickets.Api.Ai;
using Testcontainers.PostgreSql;

namespace Tickets.Tests;

// Startar API:t mot en riktig PostgreSQL i en Docker-container.
public class ApiFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    private readonly PostgreSqlContainer _db = new PostgreSqlBuilder().WithImage("pgvector/pgvector:pg17").Build();

    public FakeClassifier Classifier { get; } = new();
    public FakeEmbedder Embedder { get; } = new();

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseSetting("ConnectionStrings:Default", _db.GetConnectionString());
        builder.UseSetting("SeedDemoData", "false");
        builder.ConfigureTestServices(services =>
        {
            services.AddSingleton<ITicketClassifier>(Classifier);
            services.AddSingleton<IEmbedder>(Embedder);
            services.AddSingleton<IReplyWriter, FakeReplyWriter>();
        });
    }

    public Task InitializeAsync() => _db.StartAsync();

    public new Task DisposeAsync() => _db.DisposeAsync().AsTask();
}
