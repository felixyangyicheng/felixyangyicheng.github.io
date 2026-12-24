using Markdig;

namespace Capybara.Shared;

/// <summary>
/// Shared Markdig pipeline used to render the site's Markdown content
/// (the portfolio README on the home page and the documentation pages).
/// Replaces the BootstrapBlazor.Markdown viewer component as part of the
/// single-UI-framework (MudBlazor) convergence.
/// </summary>
public static class MarkdownRenderer
{
    private static readonly MarkdownPipeline Pipeline =
        new MarkdownPipelineBuilder().UseAdvancedExtensions().Build();

    public static string ToHtml(string? markdown)
    {
        return Markdown.ToHtml(markdown ?? string.Empty, Pipeline);
    }
}
