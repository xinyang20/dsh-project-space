# Changelog

## 0.3.3 — 2026-12-30

- Fix the compatibility check for prerelease patches such as Cordis 4.3.1-alpha.1 in DSH 0.4.1-alpha.1. Check the Cordis version resolved by the host against the installed plugin's peer range, including in standalone package verification.
- Keep existing DSH and Cordis version bounds. Report the host version and peer range on mismatch.

## 0.3.2 — 2026-12-27

- Install `dsh-project-space` from npm and manage updates through DSH's plugin details. GitHub release archives remain available for manual installs.
- Support Cordis 4.3 and DSH 0.4.0-rc.1. Keep historical exclusions while removing the upper bound for future DSH releases.
- Test the published npm package daily. Verify workspace isolation, draft reuse and native plugin navigation.

## 0.3.1 — 2026-12-25

- Support DSH Web 0.4 starting at 0.4.0-alpha.1. Use the default environment's main directory for file registration and session membership for library selection.
- Keep resource lists, source sessions and conversation drafts separate when workspaces share a directory.
- Pin new workspace file registrations to their original paths. Earlier relative records and uploaded copies remain readable.

## 0.3.0 — 2026-12-12

- Support DSH Web starting at 0.2.3-alpha.2 in the 0.2 line and 0.3.0-rc.1 in the 0.3 line.
- Add on-demand GitHub release checks, version selection and reinstall in Settings → Project resources. The host owns installation and compatibility checks.
- Ship built host and browser modules in Git tags and test representative DSH versions daily.

## 0.2.0 — 2026-11-23

- Target DSH Web 0.2.3-alpha.2 and declare the tested host version in engines.dsh.
- Restrict resource routes to the local owner and propagate temporary host authentication failures as HTTP 503.
- Update integration tests to the batch tool executor. The resource index and uploaded files retain their existing format and location.
- For DSH Web 0.2.0-rc.2, use plugin v0.1.2.

## 0.1.2 — 2026-10-08

First public release of DSH Project Space, an independently maintained community plugin for DSH Web 0.2.0-rc.2.

- Organize references and deliverables per workspace, with search, filtering, source-session links and conversation reuse.
- Preview text, images and PDFs; preserve files when removing resource records.
- Use a light gray, light blue and black interface with responsive cards and previews.
- Support uploads up to 20 MiB, including the fixed large-file Base64 validation.
- Preserve original Unicode display names while using bounded storage filenames.
- Include regression tests and an authenticated, restricted fixture for local DSH integration testing.
