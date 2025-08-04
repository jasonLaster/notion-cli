#!/bin/bash

# Notion Upload CLI Uninstall Script

echo "🗑️  Uninstalling Notion Upload CLI..."

INSTALL_DIR="$HOME/.local/bin"
BINARY_PATH="$INSTALL_DIR/notion"

if [ -L "$BINARY_PATH" ]; then
    rm "$BINARY_PATH"
    echo "✅ Removed symlink from $BINARY_PATH"
else
    echo "ℹ️  No symlink found at $BINARY_PATH"
fi

echo ""
echo "🎉 Uninstall complete!"
echo ""
echo "Note: The installation directory $INSTALL_DIR was not removed."
echo "If you want to remove it completely, run:"
echo "  rm -rf $INSTALL_DIR" 