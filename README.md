# RepoViewfinder

A browser dashboard for public GitHub projects. Open Daily review for recent commits, open work and repositories without a push for 30 days. Choose Account to change the public username. This does not sign you into GitHub.

## Discovery

Choose a topic in Discover. Try lists active repositories with at least six stars. Build lists recently updated unassigned issues tagged good first issue that mention the search term. Review the issue before volunteering. Save keeps a shortlist per account on this device. Discovery refreshes hourly while the page is running. Background tabs can be throttled.

## Run

Serve public/ with any static HTTP server. On Vercel use the included vercel.json and no build command. No API secrets or dependencies are needed. To run the live browser test with Node 24 and Chrome on Windows, run `node smoke.mjs` in this directory. Set CHROME to override the executable path.

## Coverage

The dashboard requests up to 100 repositories and checks up to 100 commits per default branch in the ten most recently pushed repositories. Counts include all authors. GitHub responses are cached locally for 15 minutes for review and one hour for discovery. Refresh bypasses the cache and consumes GitHub API requests. Unauthenticated GitHub limits apply. The site cannot see uncommitted files, local branches, private repositories or unpushed changes. Links open GitHub for review. No write access is requested.

