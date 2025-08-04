#!/usr/bin/env bun

import { readdir, stat } from "fs/promises";
import { join } from "path";
import { glob } from "glob";

const NOTION_TOKEN = process.env.NOTION_TOKEN;

// Import the md-to-notion library directly
const { syncToNotion, readMarkdownFiles } = require("@vrerv/md-to-notion");

interface UploadResult {
  success: boolean;
  filePath: string;
  error?: string;
}

// Directories to exclude from search
const EXCLUDED_DIRS = [
  "node_modules",
  ".git",
  "dist",
  "build",
  ".next",
  ".cache",
];

async function findMarkdownFiles(dir: string): Promise<string[]> {
  const files: string[] = [];

  try {
    const items = await readdir(dir);

    for (const item of items) {
      // Skip excluded directories
      if (EXCLUDED_DIRS.includes(item)) {
        continue;
      }

      const fullPath = join(dir, item);
      const stats = await stat(fullPath);

      if (stats.isDirectory()) {
        // Recursively search subdirectories
        const subFiles = await findMarkdownFiles(fullPath);
        files.push(...subFiles);
      } else if (stats.isFile() && item.endsWith(".md")) {
        files.push(fullPath);
      }
    }
  } catch (error) {
    console.error(`Error reading directory ${dir}:`, error);
  }

  return files;
}

async function expandGlobPattern(pattern: string): Promise<string[]> {
  try {
    // Use glob to expand the pattern
    const matches = await glob(pattern, {
      ignore: EXCLUDED_DIRS.map((dir) => `**/${dir}/**`),
      absolute: true,
    });

    // Filter to only include markdown files
    return matches.filter((file) => file.endsWith(".md"));
  } catch (error) {
    console.error(`Error expanding glob pattern ${pattern}:`, error);
    return [];
  }
}

async function uploadMarkdownFile(
  pageId: string,
  filePath: string,
  isReplace: boolean = false
): Promise<UploadResult> {
  try {
    // Get relative path for logging
    const path = require("path");
    const relativePath = path.relative(process.cwd(), filePath);
    console.log(`Uploading: ${relativePath}`);

    // Create a Notion client instance
    const { Client } = require("@notionhq/client");
    const notion = new Client({ auth: NOTION_TOKEN });

    // Create folder hierarchy using relative path only
    const dirPath = path.dirname(filePath);
    const relativeDirPath = path.relative(process.cwd(), dirPath);
    const targetPageId = await createFolderHierarchy(
      notion,
      pageId,
      relativeDirPath
    );

    // Use readMarkdownFiles to create proper directory structure
    const { readMarkdownFiles } = require("@vrerv/md-to-notion");

    // Get the directory containing the file
    const fileName = path.basename(filePath, ".md");

    // Read the directory structure
    const dir = readMarkdownFiles(dirPath);

    // Filter to only include our specific file
    dir.files = dir.files.filter((file: any) => file.fileName === fileName);
    dir.pageId = targetPageId;

    // Suppress all output during upload
    const originalStdout = process.stdout.write;
    const originalStderr = process.stderr.write;

    // Override stdout and stderr to suppress output
    process.stdout.write = () => true;
    process.stderr.write = () => true;

    try {
      // Use the md-to-notion library with correct parameters
      const result = await syncToNotion(
        notion, // notion client
        targetPageId, // page ID (now the folder page)
        dir, // dir object
        new Map(), // linkMap
        isReplace // deleteNonExistentFiles (we'll use this for replace)
      );

      console.log(`✅ ${relativePath}`);
      return { success: true, filePath: relativePath };
    } finally {
      // Restore stdout and stderr
      process.stdout.write = originalStdout;
      process.stderr.write = originalStderr;
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    const relativePath = require("path").relative(process.cwd(), filePath);
    console.error(`❌ ${relativePath} - ${errorMessage}`);
    return { success: false, filePath: relativePath, error: errorMessage };
  }
}

async function createFolderHierarchy(
  notion: any,
  parentPageId: string,
  folderPath: string
): Promise<string> {
  const path = require("path");
  const folders = folderPath.split(path.sep).filter((folder) => folder !== ".");

  let currentPageId = parentPageId;

  for (const folder of folders) {
    try {
      // Get all child pages of the current page
      const response = await notion.blocks.children.list({
        block_id: currentPageId,
      });

      // Look for an existing page with the same title
      const existingPage = response.results.find((block: any) => {
        return (
          block.type === "child_page" && block.child_page?.title === folder
        );
      });

      if (existingPage) {
        // Use existing page
        currentPageId = existingPage.id;
      } else {
        // Create new folder page
        const newPage = await notion.pages.create({
          parent: { page_id: currentPageId },
          properties: {
            title: {
              title: [
                {
                  type: "text",
                  text: {
                    content: folder,
                  },
                },
              ],
            },
          },
        });
        currentPageId = newPage.id;
      }
    } catch (error) {
      console.error(`Error creating folder page for ${folder}:`, error);
      // Continue with parent page if folder creation fails
    }
  }

  return currentPageId;
}

function validatePageId(pageId: string): boolean {
  // Basic validation for Notion page ID format
  // Notion page IDs are typically 32 characters long
  return /^[a-zA-Z0-9]{32}$/.test(pageId);
}

async function main() {
  const args = process.argv.slice(2);

  // Check for help flag first
  if (args.includes("--help") || args.includes("-h")) {
    console.log("Notion Upload CLI");
    console.log("Upload markdown files to Notion pages");
    console.log("\nUsage:");
    console.log("  notion <page-id> <path-to-md-files>");
    console.log("\nArguments:");
    console.log("  page-id          The Notion page ID to upload to");
    console.log(
      "  path-to-md-files Path to a markdown file, directory, or glob pattern"
    );
    console.log("\nExamples:");
    console.log("  notion <page-id> ./document.md");
    console.log("  notion <page-id> ./docs");
    console.log('  notion <page-id> "./docs/*.md"');
    console.log('  notion <page-id> "./mattermost-tasks*.md"');
    console.log('  notion <page-id> "./**/*.md"');
    console.log("\nNote: Quote glob patterns to prevent shell expansion:");
    console.log('  notion <page-id> "*.md"     # Correct');
    console.log("  notion <page-id> *.md        # Shell expands first");
    console.log("\nOptions:");
    console.log(
      "  --dry-run    Show what would be uploaded without actually uploading"
    );
    console.log(
      "  --replace     Replace existing pages instead of creating new ones"
    );
    console.log("  --help        Show this help message");
    process.exit(0);
  }

  if (args.length < 2) {
    console.log("Usage: notion <page-id> <path-to-md-files>");
    console.log("Example: notion 242a334e22908019a500f348e03a4a31 ./docs");
    console.log("\nExamples:");
    console.log("  notion <page-id> ./document.md");
    console.log("  notion <page-id> ./docs");
    console.log('  notion <page-id> "./docs/*.md"');
    console.log('  notion <page-id> "./mattermost-tasks*.md"');
    console.log('  notion <page-id> "./**/*.md"');
    console.log("\nNote: Quote glob patterns to prevent shell expansion:");
    console.log('  notion <page-id> "*.md"     # Correct');
    console.log("  notion <page-id> *.md        # Shell expands first");
    console.log("\nOptions:");
    console.log(
      "  --dry-run    Show what would be uploaded without actually uploading"
    );
    console.log(
      "  --replace     Replace existing pages instead of creating new ones"
    );
    console.log("  --help        Show this help message");
    process.exit(1);
  }

  // Check if NOTION_TOKEN is available
  if (!process.env.NOTION_TOKEN) {
    console.error("❌ NOTION_TOKEN environment variable is not set");
    console.error("");
    console.error("Please set your Notion token in one of these ways:");
    console.error("");
    console.error("1. Add to your ~/.zshrc file:");
    console.error("   export NOTION_TOKEN='your-token-here'");
    console.error("   source ~/.zshrc");
    console.error("");
    console.error("2. Export for current session:");
    console.error("   export NOTION_TOKEN='your-token-here'");
    console.error("");
    console.error("3. Run with token inline:");
    console.error("   NOTION_TOKEN='your-token-here' notion <page-id> <path>");
    console.error("");
    console.error("To get your Notion token:");
    console.error("1. Go to https://www.notion.so/my-integrations");
    console.error("2. Create a new integration");
    console.error("3. Copy the 'Internal Integration Token'");
    process.exit(1);
  }

  const pageId = args[0];
  const pathToFiles = args[1];
  const isDryRun = args.includes("--dry-run");
  const isReplace = args.includes("--replace");

  // Validate page ID
  if (!validatePageId(pageId)) {
    console.error(
      "❌ Invalid page ID format. Notion page IDs should be 32 characters long."
    );
    console.error("Example: 242a334e22908019a500f348e03a4a31");
    process.exit(1);
  }

  try {
    let filesToUpload: string[] = [];

    // Check if the path contains glob patterns
    if (
      pathToFiles.includes("*") ||
      pathToFiles.includes("?") ||
      pathToFiles.includes("[") ||
      pathToFiles.includes("{")
    ) {
      // Handle glob pattern
      console.log(`🔍 Expanding glob pattern: ${pathToFiles}`);
      filesToUpload = await expandGlobPattern(pathToFiles);

      if (filesToUpload.length === 0) {
        console.log("❌ No markdown files found matching the pattern");
        process.exit(1);
      }
    } else {
      // Check if path is a file or directory
      const stats = await stat(pathToFiles);

      if (stats.isFile()) {
        // Single file
        if (pathToFiles.endsWith(".md")) {
          filesToUpload = [pathToFiles];
        } else {
          console.error("❌ File must be a .md file");
          process.exit(1);
        }
      } else if (stats.isDirectory()) {
        // Directory - find all markdown files
        filesToUpload = await findMarkdownFiles(pathToFiles);
      } else {
        console.error("❌ Path must be a file or directory");
        process.exit(1);
      }
    }

    if (filesToUpload.length === 0) {
      console.log("No markdown files found");
      process.exit(0);
    }

    if (isDryRun) {
      console.log(
        `🔍 Dry run: Found ${filesToUpload.length} markdown file(s) to upload`
      );
      console.log("");
      filesToUpload.forEach((file) => {
        const relativePath = require("path").relative(process.cwd(), file);
        console.log(`  - ${relativePath}`);
      });
      console.log("\n💡 Remove --dry-run to actually upload these files");
      process.exit(0);
    }

    console.log(`Found ${filesToUpload.length} markdown file(s) to upload`);
    console.log("");

    // Upload each file
    const results: UploadResult[] = [];

    for (const file of filesToUpload) {
      const result = await uploadMarkdownFile(pageId, file, isReplace);
      results.push(result);
    }

    const successCount = results.filter((r) => r.success).length;
    const failCount = results.filter((r) => !r.success).length;

    console.log("");
    console.log(`📊 Summary: ${successCount} uploaded, ${failCount} failed`);

    if (failCount > 0) {
      console.log("\nFailed uploads:");
      results
        .filter((r) => !r.success)
        .forEach((r) => console.log(`  - ${r.filePath}: ${r.error}`));
      process.exit(1);
    }
  } catch (error) {
    console.error("❌ Error:", error);
    process.exit(1);
  }
}

main();
