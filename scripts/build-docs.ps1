# PowerShell helper to generate diagrams and PDFs locally
# Requires: node, npm, mmdc (mermaid-cli), pandoc, wkhtmltopdf (optional)

# 1) Install mermaid-cli globally if not present:
#    npm i -g @mermaid-js/mermaid-cli

$root = Split-Path -Parent $MyInvocation.MyCommand.Definition
Set-Location $root

# Export Mermaid diagram to PNG
if (Get-Command mmdc -ErrorAction SilentlyContinue) {
  Write-Host "Exporting DFD_Level1.mmd -> docs/DFD_Level1.png"
  mmdc -i docs/DFD_Level1.mmd -o docs/DFD_Level1.png -w 1200
} else {
  Write-Host "mermaid-cli (mmdc) not found. Install with: npm i -g @mermaid-js/mermaid-cli"
}

# Convert Markdown docs to PDF using pandoc (if installed)
if (Get-Command pandoc -ErrorAction SilentlyContinue) {
  Write-Host "Converting docs to PDF (User Guide and Technical Documentation)"
  pandoc docs/User_Guide.md -o docs/User_Guide.pdf --pdf-engine=wkhtmltopdf
  pandoc docs/Technical_Documentation.md -o docs/Technical_Documentation.pdf --pdf-engine=wkhtmltopdf
  pandoc docs/Presentation.md -o docs/Presentation.pdf --pdf-engine=wkhtmltopdf
} else {
  Write-Host "pandoc not found. Install pandoc to generate PDFs locally."
}
