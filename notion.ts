import { Client } from "@notionhq/client";

const notion = new Client({ auth: process.env.NOTION_TOKEN });

// Simple markdown to Notion blocks converter with link support
function markdownToNotionBlocks(markdown: string) {
  const lines = markdown.split("\n");
  const blocks: any[] = [];

  for (const line of lines) {
    const trimmed = line.trim();

    if (!trimmed) continue;

    // Headings
    if (trimmed.startsWith("# ")) {
      blocks.push({
        object: "block",
        type: "heading_1",
        heading_1: {
          rich_text: processRichText(trimmed.substring(2)),
        },
      });
    } else if (trimmed.startsWith("## ")) {
      blocks.push({
        object: "block",
        type: "heading_2",
        heading_2: {
          rich_text: processRichText(trimmed.substring(3)),
        },
      });
    } else if (trimmed.startsWith("### ")) {
      blocks.push({
        object: "block",
        type: "heading_3",
        heading_3: {
          rich_text: processRichText(trimmed.substring(4)),
        },
      });
    }
    // Code blocks
    else if (trimmed.startsWith("```")) {
      // Find the closing ```
      const startIndex = lines.indexOf(line);
      const endIndex = lines.findIndex(
        (l, i) => i > startIndex && l.trim() === "```"
      );

      if (endIndex !== -1) {
        // Extract language from first line (e.g., ```javascript)
        const language = trimmed.substring(3).trim() || "plain text";

        // Get code content between the ``` markers
        const codeLines = lines.slice(startIndex + 1, endIndex);
        const code = codeLines.join("\n");

        blocks.push({
          object: "block",
          type: "code",
          code: {
            rich_text: [
              {
                type: "text",
                text: { content: code },
              },
            ],
            language: language,
          },
        });

        // Skip the lines we've already processed
        for (let i = startIndex; i <= endIndex; i++) {
          lines[i] = ""; // Mark as processed
        }
      }
    }
    // Bullet points
    else if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
      blocks.push({
        object: "block",
        type: "bulleted_list_item",
        bulleted_list_item: {
          rich_text: processRichText(trimmed.substring(2)),
        },
      });
    }
    // Numbered lists
    else if (/^\d+\.\s/.test(trimmed)) {
      blocks.push({
        object: "block",
        type: "numbered_list_item",
        numbered_list_item: {
          rich_text: processRichText(trimmed.replace(/^\d+\.\s/, "")),
        },
      });
    }
    // Blockquotes
    else if (trimmed.startsWith("> ")) {
      blocks.push({
        object: "block",
        type: "quote",
        quote: {
          rich_text: processRichText(trimmed.substring(2)),
        },
      });
    }
    // Horizontal rules
    else if (trimmed === "---" || trimmed === "***" || trimmed === "___") {
      blocks.push({
        object: "block",
        type: "divider",
        divider: {},
      });
    }
    // Regular paragraphs
    else {
      // Check if this line contains links
      const linkRegex = /\[([^\]]+)\]\(([^)]+)\)/g;
      const links = [...trimmed.matchAll(linkRegex)];

      if (links.length > 0) {
        // Split text by links and create separate blocks
        let lastIndex = 0;

        for (const link of links) {
          // Add text before link
          if (link.index! > lastIndex) {
            const textBefore = trimmed.slice(lastIndex, link.index);
            if (textBefore.trim()) {
              blocks.push({
                object: "block",
                type: "paragraph",
                paragraph: {
                  rich_text: [
                    {
                      type: "text",
                      text: { content: textBefore },
                    },
                  ],
                },
              });
            }
          }

          // Add link as separate block with URL for Notion's auto-detection
          // Process the link text for bold/italic formatting
          const linkText = link[1];
          const processedLinkText = processRichText(linkText);

          blocks.push({
            object: "block",
            type: "paragraph",
            paragraph: {
              rich_text: [
                ...processedLinkText,
                {
                  type: "text",
                  text: { content: `: ${link[2]}` },
                },
              ],
            },
          });

          lastIndex = link.index! + link[0].length;
        }

        // Add remaining text
        if (lastIndex < trimmed.length) {
          const remainingText = trimmed.slice(lastIndex);
          if (remainingText.trim()) {
            blocks.push({
              object: "block",
              type: "paragraph",
              paragraph: {
                rich_text: [
                  {
                    type: "text",
                    text: { content: remainingText },
                  },
                ],
              },
            });
          }
        }
      } else {
        // No links, process normally
        blocks.push({
          object: "block",
          type: "paragraph",
          paragraph: {
            rich_text: processRichText(trimmed),
          },
        });
      }
    }
  }

  return blocks;
}

// Enhanced rich text processing with bold, italic, and link support
function processRichText(text: string) {
  const richText: any[] = [];
  let currentIndex = 0;

  // Process bold and italic text
  const boldRegex = /\*\*(.*?)\*\*/g;
  const italicRegex = /\*(.*?)\*/g;
  let match;

  // Process bold text first
  while ((match = boldRegex.exec(text)) !== null) {
    // Add text before bold
    if (match.index > currentIndex) {
      richText.push({
        type: "text",
        text: { content: text.slice(currentIndex, match.index) },
      });
    }

    // Add bold text
    richText.push({
      type: "text",
      text: { content: match[1] },
      annotations: { bold: true },
    });

    currentIndex = match.index + match[0].length;
  }

  // Process italic text in remaining text
  const remainingText = text.slice(currentIndex);
  if (remainingText) {
    let italicIndex = 0;
    while ((match = italicRegex.exec(remainingText)) !== null) {
      // Add text before italic
      if (match.index > italicIndex) {
        richText.push({
          type: "text",
          text: { content: remainingText.slice(italicIndex, match.index) },
        });
      }

      // Add italic text
      richText.push({
        type: "text",
        text: { content: match[1] },
        annotations: { italic: true },
      });

      italicIndex = match.index + match[0].length;
    }

    // Add remaining text after italic processing
    if (italicIndex < remainingText.length) {
      richText.push({
        type: "text",
        text: { content: remainingText.slice(italicIndex) },
      });
    }
  }

  return richText.length > 0
    ? richText
    : [
        {
          type: "text",
          text: { content: text },
        },
      ];
}

// Note: Bold/italic processing removed for stability
// The current implementation focuses on link conversion and basic text processing
// Future improvements could add back rich text formatting with proper Notion API support

// CLI support
async function main() {
  const args = process.argv.slice(2);

  if (args.length < 2) {
    console.log("Usage: bun run notion.ts <page-id> <markdown-file-path>");
    console.log(
      "Example: bun run notion.ts 242a334e22908019a500f348e03a4a31 ./content.md"
    );
    process.exit(1);
  }

  const pageId = args[0];
  const markdownPath = args[1];

  try {
    // Read markdown file
    const fs = await import("fs/promises");
    const markdown = await fs.readFile(markdownPath, "utf-8");

    console.log(`Reading markdown from: ${markdownPath}`);
    console.log(`Creating page in: ${pageId}`);

    // Create the page first
    const newPage = await notion.pages.create({
      parent: { page_id: pageId },
      properties: {
        title: {
          title: [
            {
              text: {
                content: "Markdown Import",
              },
            },
          ],
        },
      },
    });

    console.log("Page created with ID:", newPage.id);

    // Convert markdown to Notion blocks and add them
    const blocks = markdownToNotionBlocks(markdown);

    if (blocks.length > 0) {
      await notion.blocks.children.append({
        block_id: newPage.id,
        children: blocks,
      });
    }

    console.log("✅ Page created with markdown content!");
    console.log("Page ID:", newPage.id);
    console.log("Blocks created:", blocks.length);
    console.log(
      "Page URL:",
      `https://notion.so/${newPage.id.replace(/-/g, "")}`
    );
  } catch (error) {
    console.error("❌ Error:", error);
    process.exit(1);
  }
}

// Run the CLI
main();

// Option 2: Create a page in a database (uncomment and use this instead)
// const databaseId = "YOUR_DATABASE_UUID_HERE";
// await notion.pages.create({
//   parent: { database_id: databaseId },
//   properties: {
//     title: {
//       title: [
//         {
//           text: {
//             content: "My Database Page",
//           },
//         },
//       ],
//     },
//     content: {
//       rich_text: [
//         {
//           text: { content: "This is a database page" },
//         },
//       ],
//     },
//   },
// });
