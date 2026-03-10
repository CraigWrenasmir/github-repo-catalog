# GitHub Repo Catalog

Small webpage that catalogs CraigWrenasmir public GitHub repositories as searchable tiles and is ready for GitHub Pages deployment.

## Refresh the data

```sh
node scripts/refresh-data.mjs
```

This uses the public GitHub API by default. In GitHub Actions it can also use `GITHUB_TOKEN` for higher rate limits.

## Open the page

Open [index.html](/Users/craigsmith/github-repo-catalog/index.html) directly in a browser, or serve the folder locally:

```sh
cd /Users/craigsmith/github-repo-catalog
python3 -m http.server 4173
```

## Notes

- The public site lists public repos only.
- `repos-data.js` is generated and committed so GitHub Pages can serve a static site.
