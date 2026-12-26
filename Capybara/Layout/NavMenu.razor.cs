using System.IO;
using System.Text.Json.Serialization;


namespace Capybara.Layout
{
    public partial class NavMenu
    {
        public class DocItem
        {
            public string Title { get; set; } = string.Empty;
            public string Url { get; set; } = string.Empty;
            public bool IsFolder { get; set; }

            [JsonConverter(typeof(ChildrenListConverter))]
            public List<DocItem> Children { get; set; } = new();
        }

        /// <summary>
        /// nav-structure.json used to serialize a single-child folder's "Children"
        /// as a bare object (PowerShell unrolls one-element output). Binding that to
        /// List&lt;DocItem&gt; threw, the catch swallowed it and the whole Docs nav
        /// group stayed stuck at "Loading..." forever. The generator now always
        /// emits arrays; this converter additionally tolerates the legacy object
        /// (and null) shapes so one malformed file can never blank out the nav.
        /// </summary>
        private sealed class ChildrenListConverter : JsonConverter<List<DocItem>>
        {
            public override List<DocItem> Read(ref Utf8JsonReader reader, Type typeToConvert, JsonSerializerOptions options)
            {
                var list = new List<DocItem>();
                if (reader.TokenType == JsonTokenType.StartArray)
                {
                    while (reader.Read() && reader.TokenType != JsonTokenType.EndArray)
                    {
                        var item = JsonSerializer.Deserialize<DocItem>(ref reader, options);
                        if (item != null)
                        {
                            list.Add(item);
                        }
                    }
                }
                else if (reader.TokenType == JsonTokenType.StartObject)
                {
                    var single = JsonSerializer.Deserialize<DocItem>(ref reader, options);
                    if (single != null)
                    {
                        list.Add(single);
                    }
                }
                else if (reader.TokenType != JsonTokenType.Null)
                {
                    reader.Skip();
                }
                return list;
            }

            public override void Write(Utf8JsonWriter writer, List<DocItem> value, JsonSerializerOptions options)
            {
                writer.WriteStartArray();
                foreach (var item in value)
                {
                    JsonSerializer.Serialize(writer, item, options);
                }
                writer.WriteEndArray();
            }
        }

        [Inject] private HttpClient Http { get; set; } = default!;
        private List<DocItem>? docs;

        protected override async Task OnInitializedAsync()
        {
            try
            {
                var wrapper = await Http.GetFromJsonAsync<DocItem>("docs/nav-structure.json");
                docs = wrapper?.Children ?? new List<DocItem>();
            }
            catch (Exception ex)
            {
                // Leave the group expanded-but-empty instead of the old null, which
                // rendered "Chargement de la documentation..." indefinitely.
                docs = new List<DocItem>();
                Console.WriteLine($"Erreur de chargement de la navigation Docs : {ex.Message}");
            }
        }

        private RenderFragment BuildNav(DocItem item) => builder =>
        {
            var index = 0;

            if (item.IsFolder)
            {
                builder.OpenComponent<MudNavGroup>(index++);
                builder.AddAttribute(index++, "Title", item.Title);
                builder.AddAttribute(index++, "Icon", Icons.Material.Rounded.Folder);
                builder.AddAttribute(index++, "Expanded", false);

                builder.AddAttribute(index++, "ChildContent", (RenderFragment)(childBuilder =>
                {
                    foreach (var child in item.Children)
                    {
                        childBuilder.AddContent(index++, BuildNav(child));
                    }
                }));

                builder.CloseComponent();
            }
            else
            {
                // A leaf without a URL would render a link that navigates nowhere;
                // show it as plain text instead.
                if (string.IsNullOrEmpty(item.Url))
                {
                    builder.OpenComponent<MudText>(index++);
                    builder.AddAttribute(index++, "ChildContent", (RenderFragment)(childBuilder =>
                    {
                        childBuilder.AddContent(index++, item.Title);
                    }));
                    builder.CloseComponent();
                    return;
                }

                builder.OpenComponent<MudNavLink>(index++);
                builder.AddAttribute(index++, "Href", item.Url);
                builder.AddAttribute(index++, "Icon", Icons.Material.Rounded.Description);
                builder.AddAttribute(index++, "IconColor", Color.Info);

                builder.AddAttribute(index++, "ChildContent", (RenderFragment)(childBuilder =>
                {
                    childBuilder.AddContent(index++, item.Title);
                }));

                builder.CloseComponent();
            }
        };
    }
}
