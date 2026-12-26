# Regenerates wwwroot/docs/nav-structure.json from the Capybara/Docs tree.
# Run by CI before publish; also run locally so the checked-in copy matches.
#
# URL / format notes (all three used to be broken):
#  - Links must target /tutos/{TypeName}/{MarkDownName} (DocComponent.razor route);
#    the old "/docs/..." prefix pointed every entry at the NotFound page.
#  - Folder/file case is preserved: the page fetches the .md from
#    raw.githubusercontent, which is case-sensitive ("jenkins" 404s against "Jenkins").
#    The old ".ToLower()" broke that fetch even for existing documents.
#  - "Children" must ALWAYS be a JSON array. PowerShell unrolls single-element
#    function output, which used to serialize an only-child folder as a JSON object;
#    the client deserializes into List<DocItem>, so the whole payload threw and the
#    entire Docs nav group silently disappeared.

$root = Join-Path $PSScriptRoot ".." -Resolve
$docsPath = Join-Path $root "Docs"
$outputPath = Join-Path $root "wwwroot/docs/nav-structure.json"

function Get-DocStructure {
    param(
        [string]$Path,
        [string]$BaseUrl = ""
    )

    $result = New-Object System.Collections.ArrayList

    Get-ChildItem -Path $Path | ForEach-Object {
        $item = $_
        # Ignore hidden and special entries
        if ($item.Name.StartsWith(".") -or $item.Name.StartsWith("_")) { return }

        # Assign to a variable first: a one-element array emitted straight from an
        # if-expression inside a hashtable literal gets unrolled to that element
        # (PowerShell output enumeration); plain variable assignment preserves it.
        if ($item.PSIsContainer) {
            $children = @(Get-DocStructure -Path $item.FullName -BaseUrl "$BaseUrl/$($item.Name)")
        } else {
            $children = @()
        }

        $node = @{
            Title = ($item.BaseName -replace '[-_]', ' ').Trim()
            Url = if ($item.Extension -eq ".md") { "/tutos$BaseUrl/$($item.BaseName)" } else { "" }
            IsFolder = $item.PSIsContainer
            Children = $children
        }

        $result.Add($node) > $null
    }

    # Folders first, then files, each sorted by title
    return @($result | Sort-Object { -[int]$_.IsFolder }, Title)
}

# @() keeps an array even when a folder has exactly zero or one child; the result
# goes through a variable so the literal cannot unroll it (see note above).
$rootChildren = @(Get-DocStructure -Path $docsPath)

$structure = @{
    Title = "Docs"
    Url = "/tutos"
    IsFolder = $true
    Children = $rootChildren
}

$structure | ConvertTo-Json -Depth 10 | Out-File $outputPath -Encoding UTF8
Write-Host "Navigation structure regenerated."
