# Git Tree Compare for RSCode: design

Date: 2026-12-18. Status: draft for review.

## Intent

Make this fork of [letmaik/vscode-git-tree-compare](https://github.com/letmaik/vscode-git-tree-compare)
work in RSCode, and publish it on Open VSX for other RSCode users. The job it does is the original's:
a sidebar list of every file a branch or worktree changed against its base (`main`/`master`), each
opening a diff.

RSCode is a native Rust (GPUI) editor that runs VS Code's extension host under Bun. It implements
only part of VS Code's workbench, so the port works around the parts it lacks.

## Goals

- The Git Tree Compare panel appears in RSCode, in its own activity bar icon.
- Every feature RSCode can support works: tree/list view, change base, merge/full mode, change
  worktree, checkboxes, menus, single-file diffs, open all changes.
- Published on Open VSX under its own name and publisher, crediting the original.
- License-clean: no LGPL code in the bundle, no third-party artwork needing attribution.

## Non-goals

- Working in VS Code or other forks. Open VSX cannot restrict an extension to one editor, so the
  name and README say plainly it is built for RSCode.
- Upstreaming changes to letmaik's repository (possible later, not part of this work).
- New features beyond the original's.

## Anti-goals

- A panel that appears but silently drops controls (menus or buttons hidden by conditions RSCode
  cannot evaluate).
- "Open All Changes" opening an unbounded number of tabs on a large branch without asking.

## What RSCode supports (measured 2026-12-18 with a throwaway probe extension)

| Feature | RSCode |
|---|---|
| Custom activity bar container, panel container, views in Source Control/Explorer | Works |
| `when` conditions using `config.*` | **Always false**: the view or menu item is hidden |
| `when` conditions on context keys set with `setContext` | Works |
| Tree items: checkboxes, descriptions, file decorations, title buttons, `…` menu, submenus, right-click menu | Works |
| `vscode.diff` with plain files and with `git:` URIs from the git extension | Works |
| `vscode.changes` (multi-file diff editor) | **Fails**: `command '_workbench.changes' not found` |
| Git extension API (`getAPI(1)`, repositories, `toGitUri`) | Works |
| `authentication.getSession('github', …, { silent: true })` | API present; interactive sign-in untested |

The original panel never appeared because its view is gated on `config.git.enabled`.

## Approaches

- **A. One extension for every editor.** Detect RSCode at runtime and switch to fallbacks; unchanged
  behaviour elsewhere. Wider reach, but every fallback needs testing in two editors.
- **B. RSCode only (chosen).** Change the extension to what RSCode supports, with no second code path.
  Chosen because the extension is for RSCode users only.
- **C. Send general fixes upstream.** Complements A or B; deferred.

## Design

1. **Config-driven conditions become context keys.** Six settings are read in `when` clauses:
   `git.enabled`, `gitTreeCompare.diffMode`, `.openChanges`, `.openChangesWithDifftool`,
   `.showCheckboxes`, `.showCommitsPanel`. At activation and on every configuration change the
   extension sets a matching context key (for example `gitTreeCompare.cfg.diffMode`), and every
   `config.*` reference in `package.json` is rewritten to use those keys. The mapping from settings to
   context keys is a pure function with unit tests, and a test fails if any `when` clause in
   `package.json` still contains `config.`.
2. **Open All Changes opens one diff tab per file** with `vscode.diff`, in the same left/right order
   the multi-diff used. Above 20 files it asks for confirmation first. The `vscode.changes` call is
   removed.
3. **License cleanup.** Upgrade `jschardet` from 3.0.0 (LGPL-2.1+) to 4.x (0BSD) and adapt the one call
   site (`src/git/encoding.ts`). Keep `LICENSE`, `ThirdPartyNotices.txt` and the VS Code git icons'
   credit.
4. **New identity.** Display name "Git Tree Compare for RSCode", extension name
   `rscode-git-tree-compare`, publisher `troglodyte`, repository URL pointing at the fork. README opens
   with what it is, that it is for RSCode, and credit to the original.
5. **Initials icon.** Replace the Twemoji Christmas tree with "GTC" lettering: a 128 px `logo.png` for
   the Open VSX listing and a single-colour `logo.svg` for the activity bar. `resources/README` (the
   Twemoji credit) is removed.
6. **Publishing.** Build with `@vscode/vsce`, publish with `ovsx` to the `troglodyte` namespace.
   Creating the Open VSX account, signing its publisher agreement and generating the token are the
   user's steps.

## Calls made by Claude (check these)

- Context key prefix `gitTreeCompare.cfg.` and the 20-file confirmation threshold.
- First release version `0.1.0`, not continuing upstream's `1.21.0`.
- Unit tests with Vitest, added for the new pure functions only (the repository has no test suite).
- The GitHub pull request comparison is kept and checked by hand during verification; if
  interactive sign-in fails in RSCode it is hidden rather than fixed.

## Changes after hand-testing in RSCode (2026-12-18)

- Activation on `onStartupFinished`: the view was hidden behind context keys only `activate()` sets.
- Right-click entries that duplicate inline actions removed: RSCode shows inline actions in the right-click menu.
- Title overflow actions moved into a `…` More Actions submenu button: RSCode draws no overflow menu.
- The GitHub pull request comparison was removed at the user's request; Change Base with a remote branch
  (for example `origin/master`) covers comparing against a remote, on Bitbucket as well as GitHub.

## Left to the builder

- Exact context key names and where the configuration listener lives.
- Whether `jschardet` 4.x needs more than a type-definition change at its call site.
