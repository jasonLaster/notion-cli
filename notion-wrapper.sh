#!/bin/bash

# Notion CLI Wrapper Script
# This ensures environment variables are properly passed to the binary

# Get the directory where the TypeScript file is located
# Since this script is symlinked, we need to resolve the symlink
SCRIPT_DIR="$(cd "$(dirname "$(readlink -f "${BASH_SOURCE[0]}")")" && pwd)"

# Extract NOTION_TOKEN from .zshrc without running the full shell configuration
if [ -f "$HOME/.zshrc" ] && [ -z "$NOTION_TOKEN" ]; then
    # Try to find NOTION_TOKEN in .zshrc (with or without export)
    NOTION_TOKEN=$(grep "^NOTION_TOKEN=" "$HOME/.zshrc" | cut -d'=' -f2- | tr -d "'" | tr -d '"')
    if [ -z "$NOTION_TOKEN" ]; then
        NOTION_TOKEN=$(grep "^export NOTION_TOKEN=" "$HOME/.zshrc" | cut -d'=' -f2- | tr -d "'" | tr -d '"')
    fi
    if [ -n "$NOTION_TOKEN" ]; then
        export NOTION_TOKEN
    fi
fi

# Execute the TypeScript file with bun, ensuring environment variables are passed
exec bun "$SCRIPT_DIR/notion-upload.ts" "$@" 