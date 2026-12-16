# RepoViewfinder

[Open the live dashboard](https://repoviewfinder.vercel.app) · [Discover projects](https://repoviewfinder.vercel.app/#discover) · [Report an issue](https://github.com/Bumblebee-byte/RepoViewfinder/issues)

RepoViewfinder brings public GitHub repositories, recent changes and contribution ideas into one browser tab. Pick a repository to see the files changed in its latest commit, or browse open issues when you want something new to build.

[![Repository list and latest commit with file-level additions and deletions](preview.png)](https://repoviewfinder.vercel.app)

## Explore a workspace

1. Open **Settings** and enter a public GitHub username. Your GitHub username is the default when available. Changing the viewed profile resets the shortlist.
2. In **Repositories**, filter by language, default branch or status. Use **Add Repository** to include a public project from another owner.
3. Select a row to inspect its latest commit. **Full history** opens GitHub and **Open in Editor** opens github.dev.
4. Check **Workspace** for open issues, pull requests and projects with no pushes in 30 days. **Activity** charts the past seven days.

## Find something to build

Choose a topic in **Discover**. **Try** shows repositories with at least six stars and a push in the last 30 days. **Build** searches for unassigned, open issues labeled `good first issue` updated within 14 days. Read the issue and contribution guidelines before starting work.

Save a project or issue to revisit it under **Saved** across sessions. Discovery refreshes hourly while the page is running. Browsers may pause background tabs.

## Run locally

The site uses HTML, CSS and JavaScript modules. Serving the sign-in screen needs no build step or packages. For working sign-in on your own deployment, configure your own Supabase project as described below. With Git and Python 3 installed, run

```sh
git clone https://github.com/Bumblebee-byte/RepoViewfinder.git
cd RepoViewfinder
python -m http.server 8000 --bind 127.0.0.1 --directory public
```

Visit [localhost:8000](http://localhost:8000). Any static server serving the `public/` directory also works.

## Authentication and storage

Sign in with GitHub or Vercel in a new tab. For Vercel accounts, choose the public GitHub profile to view in Settings. The application uses Supabase Auth with PKCE. A short-lived session lives only in page memory. Reloading or closing the page ends local access. Use **Sign out** to end the Supabase session explicitly. Supabase Auth maintains identity and sign-in records.

For a separate installation, apply the SQL files in `supabase/migrations` in order, configure GitHub and a custom OIDC provider named `custom:vercel` (issuer `https://vercel.com`, scopes `openid, email`) with the exact Supabase callback, and set the site URL to your deployment origin. Use your own Supabase URL and publishable key in `public/auth.js` and update the connection allowlist in `vercel.json`. Keep OAuth secrets in the provider dashboard. Never use a service-role key in the client.

## Test and deploy

Run `node smoke.mjs` from the repository root with Node.js 24 and Chrome installed. Set `CHROME` to the browser executable if it is outside the default Windows installation path. The local test opens the sign-in screen and uses a signed-out fixture with live GitHub responses and checks repository details, mobile layout, discovery and saving.

For Vercel, import this repository as a static project with no build command. [vercel.json](vercel.json) sets the output directory to `public` and defines the security headers.

## Data and limits

- The browser reads the public GitHub REST API directly. Private repositories, uncommitted files and unpushed changes are outside its scope.
- The workspace loads up to 100 repositories. Activity includes all authors on the default branches of the ten most recently pushed repositories, up to 100 commits per repository.
- Supabase saves preferences, extra repository metadata and saved items per user. Row-level security restricts each account to its own record. Public API responses stay in memory only. Review data is cached for 15 minutes and discovery for one hour. Repeated refreshes can hit GitHub's unauthenticated rate limits.



