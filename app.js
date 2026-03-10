const owner = "CraigWrenasmir";
let repos = [];

const searchInput = document.querySelector("#searchInput");
const repoGrid = document.querySelector("#repoGrid");
const repoCount = document.querySelector("#repoCount");
const updatedStamp = document.querySelector("#updatedStamp");
const emptyState = document.querySelector("#emptyState");

const formatter = new Intl.DateTimeFormat("en-AU", {
  dateStyle: "medium",
});

function relativeDate(value) {
  const ms = Date.now() - new Date(value).getTime();
  const days = Math.max(0, Math.floor(ms / 86400000));
  if (days === 0) return "updated today";
  if (days === 1) return "updated 1 day ago";
  return `updated ${days} days ago`;
}

function cardTemplate(repo) {
  const topics = (repo.topics || []).slice(0, 4)
    .map((topic) => `<span>${topic}</span>`)
    .join("");
  const liveLink = repo.liveUrl
    ? `<a class="repo-link repo-link-primary" href="${repo.liveUrl}" target="_blank" rel="noreferrer">Open live page</a>`
    : "";

  return `
    <article class="repo-card">
      <div class="repo-head">
        <h2 class="repo-name">${repo.name}</h2>
        <span class="repo-badge ${repo.isPrivate ? "private" : "public"}">
          ${repo.isPrivate ? "Private" : "Public"}
        </span>
      </div>
      <p class="repo-summary">${repo.summary}</p>
      <div class="repo-meta">
        ${repo.language ? `<span>${repo.language}</span>` : ""}
        ${repo.isArchived ? "<span>Archived</span>" : ""}
        ${repo.liveUrl ? "<span>Public page</span>" : ""}
        <span>${relativeDate(repo.updatedAt)}</span>
      </div>
      ${topics ? `<div class="repo-topics">${topics}</div>` : ""}
      <div class="repo-footer">
        ${liveLink}
        <a class="repo-link" href="${repo.url}" target="_blank" rel="noreferrer">Open on GitHub</a>
        <div class="repo-path">Last updated ${formatter.format(new Date(repo.updatedAt))}</div>
      </div>
    </article>
  `;
}

function filterRepos() {
  const query = searchInput.value.trim().toLowerCase();

  return repos.filter((repo) => {
    if (!query) return true;

    const haystack = [
      repo.name,
      repo.summary,
      repo.language,
      ...(repo.topics || []),
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    return haystack.includes(query);
  });
}

function render() {
  const visibleRepos = filterRepos();
  repoGrid.innerHTML = visibleRepos.map(cardTemplate).join("");
  repoCount.textContent = `${visibleRepos.length} of ${repos.length} repos shown`;
  updatedStamp.textContent = "Live data from GitHub";
  emptyState.hidden = visibleRepos.length !== 0;
}

async function loadRepos() {
  repoCount.textContent = "Loading repos...";
  updatedStamp.textContent = "Fetching from GitHub";

  try {
    const headers = {
      Accept: "application/vnd.github+json",
    };
    const allRepos = [];

    for (let page = 1; page <= 10; page += 1) {
      const url = new URL(`https://api.github.com/users/${owner}/repos`);
      url.searchParams.set("per_page", "100");
      url.searchParams.set("page", String(page));
      url.searchParams.set("sort", "updated");
      url.searchParams.set("direction", "desc");

      const response = await fetch(url, { headers });
      if (!response.ok) {
        throw new Error(`GitHub API returned ${response.status}`);
      }

      const pageRepos = await response.json();
      allRepos.push(...pageRepos);

      if (pageRepos.length < 100) break;
    }

    repos = allRepos
      .filter((repo) => !repo.fork)
      .map((repo) => ({
        name: repo.name,
        summary: repo.description || `${repo.name.replace(/[-_]+/g, " ")} project repository.`,
        url: repo.html_url,
        liveUrl: resolveLiveUrl(repo),
        isPrivate: false,
        isArchived: repo.archived,
        updatedAt: repo.updated_at,
        language: repo.language || "",
        topics: repo.topics || [],
      }));

    render();
  } catch (error) {
    repoGrid.innerHTML = "";
    repoCount.textContent = "Could not load repos";
    updatedStamp.textContent = "GitHub fetch failed";
    emptyState.hidden = false;
    emptyState.textContent = `Unable to load repo data right now. ${error.message}`;
  }
}

searchInput.addEventListener("input", render);

loadRepos();

function resolveLiveUrl(repo) {
  if (repo.homepage) {
    return repo.homepage;
  }

  if (!repo.has_pages) {
    return "";
  }

  const ownerSlug = owner.toLowerCase();
  if (repo.name.toLowerCase() === `${ownerSlug}.github.io`) {
    return `https://${ownerSlug}.github.io/`;
  }

  return `https://${ownerSlug}.github.io/${repo.name}/`;
}
