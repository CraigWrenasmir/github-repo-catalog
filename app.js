const repos = Array.isArray(window.REPO_CATALOG) ? window.REPO_CATALOG : [];

const searchInput = document.querySelector("#searchInput");
const localToggle = document.querySelector("#localToggle");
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

  const localPath = repo.localPath
    ? `<div class="repo-path">${repo.localPath}</div>`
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
        <span>${relativeDate(repo.updatedAt)}</span>
      </div>
      ${topics ? `<div class="repo-topics">${topics}</div>` : ""}
      <div class="repo-footer">
        <a class="repo-link" href="${repo.url}" target="_blank" rel="noreferrer">Open on GitHub</a>
        <div class="repo-path">Last updated ${formatter.format(new Date(repo.updatedAt))}</div>
        ${localPath}
      </div>
    </article>
  `;
}

function filterRepos() {
  const query = searchInput.value.trim().toLowerCase();
  const localOnly = localToggle.checked;

  return repos.filter((repo) => {
    if (localOnly && !repo.localPath) return false;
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
  updatedStamp.textContent = window.REPO_CATALOG_UPDATED_AT
    ? `Data refreshed ${formatter.format(new Date(window.REPO_CATALOG_UPDATED_AT))}`
    : "Data refresh date unavailable";
  emptyState.hidden = visibleRepos.length !== 0;
}

searchInput.addEventListener("input", render);
localToggle.addEventListener("change", render);

render();
