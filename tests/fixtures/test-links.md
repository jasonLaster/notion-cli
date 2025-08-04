# Enhanced Markdown Test

This is a test of the enhanced markdown converter with **bold text**, _italic text_, and [links](https://github.com/vrerv/md-to-notion).

## Features Added

- **Link support** - [GitHub](https://github.com) and [Notion API](https://developers.notion.com)
- **Mixed formatting** - [**Bold links**](https://example.com) and [_italic links_](https://example.org)
- **Code blocks** with proper language detection

## Code Example

```javascript
// This is a code block with links in comments
const notion = new Client({ auth: process.env.NOTION_TOKEN });
// See: https://github.com/makenotion/notion-sdk-js
```

## Links in Lists

- [First link](https://example1.com)
- [**Bold link**](https://example2.com)
- [_Italic link_](https://example3.com)

## Numbered Links

1. [Step one](https://step1.com)
2. [**Bold step**](https://step2.com)
3. [_Italic step_](https://step3.com)

> This is a blockquote with a [link](https://blockquote-link.com) inside it.

---

## Mixed Content

This paragraph has **bold text**, _italic text_, and a [link to the md-to-notion repo](https://github.com/vrerv/md-to-notion) that inspired these improvements.

### Subsection with Links

- [GitHub](https://github.com) - Code hosting
- [Notion](https://notion.so) - Note taking
- [**Bold GitHub**](https://github.com) - With formatting
