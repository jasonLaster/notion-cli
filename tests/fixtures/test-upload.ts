#!/usr/bin/env bun

import { readdir, stat } from "fs/promises";
import { join } from "path";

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

async function testFileDiscovery() {
  console.log("🔍 Testing file discovery...");

  const files = await findMarkdownFiles("tests/fixtures");

  console.log(`Found ${files.length} markdown files:`);
  files.forEach((file) => {
    console.log(`  - ${file}`);
  });

  console.log("\n✅ File discovery test completed");
}

async function testSpecificFiles() {
  console.log("\n🔍 Testing specific file existence...");

  const expectedFiles = [
    "tests/fixtures/project/overview.md",
    "tests/fixtures/project/docs/README.md",
    "tests/fixtures/project/docs/api.md",
  ];

  for (const file of expectedFiles) {
    try {
      await stat(file);
      console.log(`✅ ${file} exists`);
    } catch (error) {
      console.log(`❌ ${file} not found`);
    }
  }

  console.log("\n✅ Specific file test completed");
}

async function main() {
  console.log("🧪 Running test suite...\n");

  await testFileDiscovery();
  await testSpecificFiles();

  console.log("\n🎉 All tests completed!");
}

main().catch(console.error);
