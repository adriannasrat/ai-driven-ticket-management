using System.ComponentModel.DataAnnotations.Schema;
using Pgvector;

namespace Tickets.Api.Knowledge;

// En artikel i kunskapsbasen som AI:n kan använda när den föreslår svar.
public class KnowledgeArticle
{
    public int Id { get; set; }
    public required string Title { get; set; }
    public required string Content { get; set; }

    // Vektorn som används för att hitta artiklar som liknar ett ärende. Null tills den har räknats ut.
    [Column(TypeName = "vector(768)")]
    public Vector? Embedding { get; set; }
}
