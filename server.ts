import { readdir, readFile, writeFile } from "fs/promises";
import { join } from "path";
import { execSync } from "child_process";

let currentDir = "";
let dirStructure: any = null;

const app = Bun.serve({
  port: 3000,
  async fetch(req) {
    const url = new URL(req.url);

    if (req.method === "OPTIONS") {
      return new Response(null, {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type",
        },
      });
    }

    // Pick directory
    if (req.method === "POST" && url.pathname === "/pick-directory") {
      try {
        const { dirPath } = await req.json();
        console.log("📁 Loading directory:", dirPath);
        currentDir = dirPath;
        dirStructure = await buildTree(currentDir);
        console.log("✓ Tree built successfully");
        return new Response(JSON.stringify({ success: true, tree: dirStructure, path: currentDir }), {
          headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
        });
      } catch (e: any) {
        console.error("❌ Error:", e.message);
        return new Response(JSON.stringify({ success: false, error: e.message }), {
          status: 500,
          headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
        });
      }
    }

    // Write file - Bun gets clipboard content natively
    if (req.method === "POST" && url.pathname === "/write-file") {
      try {
        const { path } = await req.json();
        const filePath = pathToFilePath(path);
        
        // Get clipboard content using native command
        const clipboardContent = getClipboard();
        
        console.log("✏️ Writing to:", filePath);
        await writeFile(filePath, clipboardContent, "utf-8");
        console.log("✓ File written successfully");
        return new Response(JSON.stringify({ success: true }), {
          headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
        });
      } catch (e: any) {
        console.error("❌ Write error:", e.message);
        return new Response(JSON.stringify({ success: false, error: e.message }), {
          status: 500,
          headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
        });
      }
    }

    // Serve index.html
    if (url.pathname === "/") {
      return new Response(Bun.file("index.html"));
    }

    if (url.pathname === "/style.css") {
      return new Response(Bun.file("style.css"));
    }

    if (url.pathname === "/app.js") {
      return new Response(Bun.file("app.js"));
    }

    return new Response("Not Found", { status: 404 });
  },
});

function getClipboard(): string {
  try {
    const result = execSync('powershell -NoProfile -Command "Get-Clipboard"', {
      encoding: 'utf-8',
      stdio: ['pipe', 'pipe', 'ignore']
    });
    return result;
  } catch (e) {
    console.error("Clipboard error:", e);
    return "";
  }
}

async function buildTree(dirPath: string): Promise<any> {
  try {
    const entries = await readdir(dirPath, { withFileTypes: true });
    const items: any[] = [];

    for (const entry of entries) {
      const fullPath = join(dirPath, entry.name);
      if (entry.isDirectory()) {
        items.push({
          name: entry.name,
          kind: "directory",
          children: await buildTree(fullPath),
        });
      } else {
        items.push({
          name: entry.name,
          kind: "file",
        });
      }
    }

    return items.sort((a, b) => {
      if (a.kind !== b.kind) return a.kind === "directory" ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
  } catch (e) {
    console.error("Tree build error:", e);
    return [];
  }
}

function pathToFilePath(pathStr: string): string {
  const parts = pathStr.split(".");
  let result = currentDir;

  for (let i = 1; i < parts.length; i++) {
    const index = parseInt(parts[i]);
    let current = dirStructure;

    for (let j = 1; j < i; j++) {
      const idx = parseInt(parts[j]);
      if (current[idx] && current[idx].kind === "directory" && current[idx].children) {
        current = current[idx].children;
      }
    }

    if (current && current[index]) {
      result = join(result, current[index].name);
    }
  }

  console.log("Path lookup:", pathStr, "->", result);
  return result;
}

console.log(`🚀 Bun server running at http://localhost:3000`);