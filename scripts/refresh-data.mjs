import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

const home = os.homedir();
const owner = process.env.GITHUB_OWNER || process.env.GITHUB_REPOSITORY_OWNER || "CraigWrenasmir";
const projectRoot = path.resolve(import.meta.dirname, "..");
const outputPath = path.join(projectRoot, "repos-data.js");
const localRepos = discoverLocalRepos(home);
const repos = await fetchPublicRepos(owner);

const catalog = repos
  .map((repo) => {
    const localMatch = localRepos.get(repo.name.toLowerCase());
    const readmeSummary = localMatch ? extractReadmeSummary(localMatch) : "";
    const summary = normalizeSummary(repo.description) || readmeSummary || fallbackSummary(repo.name);

    return {
      name: repo.name,
      summary,
      url: repo.html_url,
      isPrivate: false,
      isArchived: repo.archived,
      updatedAt: repo.updated_at,
      language: repo.language || "",
      topics: repo.topics || [],
      localPath: localMatch || "",
    };
  })
  .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));

const payload = [
  `window.REPO_CATALOG_UPDATED_AT = ${JSON.stringify(new Date().toISOString())};`,
  `window.REPO_CATALOG = ${JSON.stringify(catalog, null, 2)};`,
  "",
].join("\n");

writeFileSync(outputPath, payload);
console.log(`Wrote ${catalog.length} repos to ${outputPath}`);

async function fetchPublicRepos(repoOwner) {
  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": "github-repo-catalog",
  };
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const allRepos = [];

  for (let page = 1; page <= 10; page += 1) {
    const url = new URL(`https://api.github.com/users/${repoOwner}/repos`);
    url.searchParams.set("per_page", "100");
    url.searchParams.set("page", String(page));
    url.searchParams.set("sort", "updated");
    url.searchParams.set("direction", "desc");

    const response = await fetch(url, { headers });
    if (!response.ok) {
      throw new Error(`GitHub API request failed: ${response.status} ${response.statusText}`);
    }

    const pageRepos = await response.json();
    allRepos.push(...pageRepos);

    if (pageRepos.length < 100) break;
  }

  return allRepos.filter((repo) => !repo.fork);
}

function discoverLocalRepos(rootDir) {
  const ignored = new Set([
    ".Trash",
    "Applications",
    "Creative Cloud Files Company Account Positive Partnerships csmith@autismspectrum.org.au 2F2F14FB610BE4750A495FC5@318f26a0610be473495c93.e",
    "Desktop",
    "Documents",
    "Downloads",
    "Library",
    "Movies",
    "Music",
    "Pictures",
    "Public",
  ]);

  const repoMap = new Map();
  const topLevelDirs = safeDirectories(rootDir)
    .filter((entry) => !ignored.has(entry.name))
    .map((entry) => path.join(rootDir, entry.name));

  for (const dir of topLevelDirs) {
    collectRepo(dir, repoMap);
    for (const child of safeDirectories(dir)) {
      collectRepo(path.join(dir, child.name), repoMap);
    }
  }

  return repoMap;
}

function collectRepo(dir, repoMap) {
  if (!existsSync(path.join(dir, ".git"))) return;

  try {
    const remote = execFileSync("git", ["-C", dir, "remote", "get-url", "origin"], {
      encoding: "utf8",
    }).trim();
    const match = remote.match(/[:/]([^/]+)\/([^/]+?)(?:\.git)?$/);
    if (match) {
      repoMap.set(match[2].toLowerCase(), dir);
    }
  } catch {
    repoMap.set(path.basename(dir).toLowerCase(), dir);
  }
}

function safeDirectories(dir) {
  try {
    return readdirSync(dir, { withFileTypes: true }).filter((entry) => entry.isDirectory());
  } catch {
    return [];
  }
}

function extractReadmeSummary(repoDir) {
  const readmeNames = ["README.md", "readme.md", "README.MD"];

  for (const name of readmeNames) {
    const filePath = path.join(repoDir, name);
    if (!existsSync(filePath)) continue;

    const text = readFileSync(filePath, "utf8")
      .replace(/\r/g, "")
      .replace(/```[\s\S]*?```/g, "")
      .replace(/!\[[^\]]*]\([^)]*\)/g, "");
    const headingMatch = text.match(/^#\s+(.+)$/m);
    const heading = headingMatch?.[1]?.trim() || "";

    const blocks = text
      .split(/\n\s*\n/)
      .map((block) => block.trim())
      .filter(Boolean);

    for (const block of blocks) {
      if (block.startsWith("#")) continue;
      if (block.startsWith("```")) continue;
      if (block.startsWith("|")) continue;
      if (/^-\s/m.test(block)) continue;
      const cleaned = block
        .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
        .replace(/[`>*_-]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
      if (/^(open|run|npm|node|python|pip|cd|git|place|clone)\b/i.test(cleaned)) continue;
      if (/(127\.0\.0\.1|localhost|^\w+:\/\/)/i.test(cleaned)) continue;
      if (/\.(jpg|jpeg|png|gif|svg|html|js|css)\b/i.test(cleaned)) continue;
      if (/(filenames|already wired|when ready|place your)/i.test(cleaned)) continue;
      if (cleaned.length >= 24) {
        return truncate(cleaned, 160);
      }
    }

    if (heading && heading.length >= 8 && !/^readme$/i.test(heading)) {
      return truncate(heading, 120);
    }
  }

  return "";
}

function normalizeSummary(text) {
  if (!text) return "";
  return truncate(text.replace(/\s+/g, " ").trim(), 160);
}

function fallbackSummary(name) {
  const title = name
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return `${title} project repository.`;
}

function truncate(text, maxLength) {
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength - 1).trimEnd()}…`;
}
