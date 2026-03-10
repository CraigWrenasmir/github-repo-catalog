# GitHub Repo Catalog

Small webpage that catalogs CraigWrenasmir public GitHub repositories as searchable tiles.
It fetches live data from the GitHub API in the browser, so the catalog refreshes automatically on each page load.

## Open the page

Open [index.html](/Users/craigsmith/github-repo-catalog/index.html) directly in a browser, or serve the folder locally:

```sh
cd /Users/craigsmith/github-repo-catalog
python3 -m http.server 4173
```

## Notes

- The public site lists public repos only.
- No GitHub Actions workflow is required for refresh because the page reads live data directly from GitHub.
