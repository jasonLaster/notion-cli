# Sample Markdown Content

This is a test markdown file to demonstrate the Notion CLI integration.

## Features

- **Bold text** and _italic text_ support
- Code blocks with syntax highlighting
- Lists and numbered lists
- Blockquotes for important information
- Horizontal rules for visual separation

## Code Example

```javascript
console.log("Hello from Notion!");
const greeting = "Welcome to the page";

function createNotionPage(content) {
  return notion.pages.create({
    parent: { page_id: pageId },
    properties: {
      title: {
        title: [{ text: { content: "New Page" } }],
      },
    },
  });
}
```

## Steps to Use

1. Create a markdown file with your content
2. Get your Notion page ID from the URL
3. Run the CLI command
4. Check your Notion page for the imported content

## Important Notes

> This is a blockquote with some important information about the process.

The CLI will:

- Read your markdown file
- Convert it to Notion blocks
- Create a new page in your specified parent page
- Add all the content blocks

---

## Another Section

This paragraph has **mixed formatting** with _italics_ and **bold** text to demonstrate rich text support.

### Subsection

- List item 1
- List item 2
- List item 3

1. Numbered item 1
2. Numbered item 2
3. Numbered item 3
