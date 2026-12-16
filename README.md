# RepoViewfinder

[Open the live dashboard](https://repoviewfinder.vercel.app) · [Discover projects](https://repoviewfinder.vercel.app/#discover) · [Report an issue](https://github.com/Bumblebee-byte/RepoViewfinder/issues)

RepoViewfinder brings public GitHub repositories, recent changes and contribution ideas into one browser tab. Pick a repository to see the files changed in its latest commit, or browse open issues when you want something new to build.

[![Repository list and latest commit with file-level additions and deletions](preview.png)](https://repoviewfinder.vercel.app)

## Explore a workspace

1. Open **Settings** and enter a public GitHub username. The demo starts with `Bumblebee-byte`.
2. In **Repositories**, filter by language, default branch or status. Use **Add Repository** to include a public project from another owner.
3. Select a row to inspect its latest commit. **Full history** opens GitHub and **Open in Editor** opens github.dev.
4. Check **Workspace** for open issues, pull requests and projects with no pushes in 30 days. **Activity** charts the past seven days.

## Find something to build

Choose a topic in **Discover**. **Try** shows repositories with at least six stars and a push in the last 30 days. **Build** searches for unassigned, open issues labeled `good first issue` updated within 14 days. Read the issue and contribution guidelines before starting work.

Save a project or issue to revisit it under **Saved** until reload. Discovery refreshes hourly while the page is running. Browsers may pause background tabs.

## Run locally

The site uses HTML, CSS and JavaScript modules. No build step, API key or package installation is required. With Git and Python 3 installed, run

```sh
git clone https://github.com/Bumblebee-byte/RepoViewfinder.git
cd RepoViewfinder
python -m http.server 8000 --bind 127.0.0.1 --directory public
```

Visit [localhost:8000](http://localhost:8000). Any static server serving the `public/` directory also works.

## Test and deploy

Run `node smoke.mjs` from the repository root with Node.js 24 and Chrome installed. Set `CHROME` to the browser executable if it is outside the default Windows installation path. The test uses live GitHub responses and checks repository details, mobile layout, discovery and saving.

For Vercel, import this repository as a static project with no build command. [vercel.json](vercel.json) sets the output directory to `public` and defines the security headers.

## Data and limits

- The browser reads the public GitHub REST API directly. Private repositories, uncommitted files and unpushed changes are outside its scope.
- The workspace loads up to 100 repositories. Activity includes all authors on the default branches of the ten most recently pushed repositories, up to 100 commits per repository.
- Preferences, saved items and responses live in page memory only and reset on reload. Review data is cached for 15 minutes and discovery for one hour. Repeated refreshes can hit GitHub's unauthenticated rate limits.

