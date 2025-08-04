#!/bin/bash

# Notion Upload CLI Installation Script

echo "🚀 Installing Notion Upload CLI..."

# Get the directory where this script is located
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# Create a symlink in a directory that's in the user's PATH
# We'll use ~/.local/bin which is commonly in PATH
INSTALL_DIR="$HOME/.local/bin"
mkdir -p "$INSTALL_DIR"

# Create the symlink to the wrapper script
ln -sf "$SCRIPT_DIR/notion-wrapper.sh" "$INSTALL_DIR/notion"

# Make sure the files are executable
chmod +x "$SCRIPT_DIR/notion-upload.ts"
chmod +x "$SCRIPT_DIR/notion-wrapper.sh"

echo "✅ Notion CLI installed to $INSTALL_DIR/notion"

# Check if ~/.local/bin is in PATH
if [[ ":$PATH:" != *":$INSTALL_DIR:"* ]]; then
    echo "⚠️  Adding $INSTALL_DIR to your PATH..."
    echo "export PATH=\"$INSTALL_DIR:\$PATH\"" >> ~/.zshrc
    echo "💡 Please restart your terminal or run 'source ~/.zshrc' to use the 'notion' command"
else
    echo "✅ $INSTALL_DIR is already in your PATH"
fi

echo ""
echo "🎉 Installation complete!"
echo ""
echo "Usage examples:"
echo "  notion <page-id> ./docs"
echo "  notion <page-id> ./document.md"
echo "  notion <page-id> ./docs --dry-run"
echo "  notion --help"
echo ""
echo "Don't forget to set your NOTION_TOKEN:"
echo "  export NOTION_TOKEN='your-token-here'"
echo "  source ~/.zshrc" 