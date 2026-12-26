# Repository and code-use monitoring

## Automated checks in this repository

The workflow at `.github/workflows/security-monitoring.yml` runs on pushes,
pull requests, manual dispatch, and a weekly schedule. It checks dependency
advisories, TypeScript, unit tests, and the production build. The regular CI
workflow also runs on pull requests and pushes.

GitHub may separately provide repository traffic information to users with
sufficient repository permissions. Check **Insights → Traffic** periodically
for aggregate views and clone counts.

## Important limits

- GitHub traffic statistics are aggregated and time-limited. They do not
  identify individual people who viewed, cloned, or downloaded a public repo.
- A workflow cannot reliably detect or prevent someone copying code that is
  already publicly downloadable.
- The monitoring workflow checks this repository's health; it is not a
  web-wide plagiarism scanner and does not prove that no copy exists.
- Do not put access tokens, private keys, signing keys, or personal data in
  source files or workflow logs.

## Recommended owner actions

1. Keep repository and account access limited to trusted collaborators.
2. Enable GitHub two-factor authentication and review collaborators,
   deploy keys, GitHub Apps, and personal access tokens regularly.
3. Enable Dependabot alerts and security updates in repository settings.
4. Review **Insights → Traffic** and the **Security** tab regularly.
5. Keep dated source releases, design files, original asset files, and
   authorship records as evidence of creation and ownership.
6. If an unauthorized copy is found, record its URL and evidence, then use
   the relevant hosting platform's copyright-reporting process. Submit reports
   only when you are the rights holder or are authorized to act for them.

## Build artifact note

Production source maps are explicitly disabled in Vite configuration. This
reduces easy source reconstruction from published map files, but JavaScript
delivered to a browser can still be inspected and copied.
