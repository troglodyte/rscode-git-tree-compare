# Git Tree Compare for RSCode Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make this fork of Git Tree Compare work in RSCode and ready to publish on Open VSX under its own name.

**Architecture:** RSCode evaluates every `config.*` `when` condition as false and has no multi-file diff editor. The extension mirrors the settings its `when` clauses read into context keys set from code, and opens one `vscode.diff` tab per file instead of calling `vscode.changes`. The rest is dependency, identity and icon changes.

**Tech Stack:** TypeScript (commonjs, webpack + ts-loader), npm, VS Code extension API 1.108, Vitest for the new pure modules, `@vscode/vsce` to package, `ovsx` to publish.

**Spec:** `docs/superpowers/specs/2026-12-18-rscode-port-design.md`

## Global Constraints

- RSCode only (VS Code 1.151.0-compatible extension host). No code path for other editors.
- No `when` clause in `package.json` may contain `config.`.
- Context keys mirroring settings are named `gitTreeCompare.cfg.<full setting id>`, for example `gitTreeCompare.cfg.git.enabled`.
- "Open All Changes" asks for confirmation above 20 files (21 or more).
- `jschardet` `^4.1.0` (0BSD). No LGPL package in `dependencies`.
- Display name `Git Tree Compare for RSCode`, `name` `rscode-git-tree-compare`, `publisher` `troglodyte`, `version` `0.1.0`, repository `https://github.com/troglodyte/rscode-git-tree-compare.git`.
- Icon: "GTC" lettering; `resources/logo.png` 128×128, `resources/logo.svg` single colour (`currentColor`).
- Keep `LICENSE`, `ThirdPartyNotices.txt`, `resources/git-icons/README`. Delete `resources/README` (Twemoji credit).
- Commits: conventional commits, no JIRA (this repo has none). If a local commit hook rejects the message for lacking a JIRA ref, stop and hand the user the exact `git commit` command to run.
- Work in a worktree of this repo on branch `feat/rscode-port`, created with superpowers:using-git-worktrees.

## Review Focus

1. **Changing a setting while RSCode is open** (for example toggling `gitTreeCompare.showCheckboxes`): the matching menu items appear or disappear without a reload. Pinned by the `affectsMirroredSetting` test in Task 1 and checked by hand in Task 5.
2. **`git.enabled` unset or not yet loaded at activation:** the panel still shows, because the fallback is `true`. Pinned by the fallback test in Task 1.
3. **Open All Changes on exactly 20 files:** opens without asking; 21 asks. Pinned by the boundary tests in Task 2.
4. **Open All Changes with added, untracked and deleted files:** added/untracked open the file, deleted opens the base version, nothing throws. Reuses `doOpenChanges`; checked by hand in Task 5.
5. **Files in a legacy encoding** (Windows-1252 content in a diff): detection gives the same answer after the `jschardet` upgrade as before. Pinned by the characterization tests in Task 3.

---

### Task 0: Commit the spec and plan, create the worktree

**Files:**
- Commit: `docs/superpowers/specs/2026-12-18-rscode-port-design.md`, `docs/superpowers/plans/2026-12-18-rscode-port.md`

- [ ] **Step 1: Commit the docs on `master`**

```bash
git add docs/superpowers
git commit -m "docs: add rscode port design and plan"
```

- [ ] **Step 2: Create the worktree** with superpowers:using-git-worktrees, branch `feat/rscode-port` from `master`. All later tasks run there.

- [ ] **Step 3: Install and confirm the baseline builds**

Run: `npm install && npm run compile`
Expected: webpack finishes with `compiled successfully` (warnings allowed, no errors).

---

### Task 1: Mirror settings into context keys

**Files:**
- Create: `src/contextKeys.ts`, `src/contextKeys.test.ts`, `src/manifest.test.ts`, `vitest.config.mts`
- Modify: `package.json` (devDependencies, `scripts.test`, every `when` clause), `src/extension.ts` (top of `activate`), `.vscodeignore`

**Interfaces:**
- Produces (in `src/contextKeys.ts`, no `vscode` import):
  - `CONTEXT_KEY_PREFIX = 'gitTreeCompare.cfg.'`
  - `MIRRORED_SETTINGS: readonly { readonly setting: string; readonly fallback: boolean | string }[]`, exactly:
    `git.enabled`→`true`, `gitTreeCompare.diffMode`→`'merge'`, `gitTreeCompare.openChanges`→`true`,
    `gitTreeCompare.openChangesWithDifftool`→`false`, `gitTreeCompare.showCheckboxes`→`false`,
    `gitTreeCompare.showCommitsPanel`→`false`
  - `contextKeyEntries(read: (setting: string) => unknown): readonly { readonly key: string; readonly value: boolean | string }[]`
  - `affectsMirroredSetting(affects: (setting: string) => boolean): boolean`
- Produces (test tooling used by Tasks 2–4): `npm test` runs `vitest run`; tests live beside source as `src/*.test.ts`.

- [ ] **Step 1: Add test tooling**

```bash
npm install --save-dev vitest@^3 typescript@^5.9
```

Add `"test": "vitest run"` to `scripts`. Create `vitest.config.mts` with `test.include: ['src/**/*.test.ts']` and `test.environment: 'node'`. Append `docs/`, `vitest.config.mts` and `src/**/*.test.ts` to `.vscodeignore`.

- [ ] **Step 2: Write the failing tests in `src/contextKeys.test.ts`**

```ts
import { describe, expect, it } from 'vitest';
import { affectsMirroredSetting, contextKeyEntries, MIRRORED_SETTINGS } from './contextKeys';

describe('contextKeyEntries', () => {
  it('maps every mirrored setting to a prefixed context key with its configured value', () => {
    const configured: Record<string, unknown> = { 'git.enabled': false, 'gitTreeCompare.diffMode': 'full' };
    const entries = contextKeyEntries((setting) => configured[setting]);
    expect(entries).toHaveLength(MIRRORED_SETTINGS.length);
    expect(entries).toContainEqual({ key: 'gitTreeCompare.cfg.git.enabled', value: false });
    expect(entries).toContainEqual({ key: 'gitTreeCompare.cfg.gitTreeCompare.diffMode', value: 'full' });
  });

  it('uses the fallback when a setting reads as undefined', () => {
    const entries = contextKeyEntries(() => undefined);
    expect(entries).toContainEqual({ key: 'gitTreeCompare.cfg.git.enabled', value: true });
    expect(entries).toContainEqual({ key: 'gitTreeCompare.cfg.gitTreeCompare.diffMode', value: 'merge' });
    expect(entries).toContainEqual({ key: 'gitTreeCompare.cfg.gitTreeCompare.showCheckboxes', value: false });
  });
});

describe('affectsMirroredSetting', () => {
  it('is true when any mirrored setting changed', () => {
    expect(affectsMirroredSetting((s) => s === 'gitTreeCompare.showCheckboxes')).toBe(true);
  });
  it('is false for unrelated settings', () => {
    expect(affectsMirroredSetting((s) => s === 'editor.fontSize')).toBe(false);
  });
});
```

- [ ] **Step 3: Write the failing manifest test in `src/manifest.test.ts`**

Read `package.json` with `node:fs`, collect every string value under a `when` key anywhere in `contributes` (views, viewsWelcome, menus, keybindings). Two tests:
- `it('has no when clause that reads config.*')`: `expect(whenClauses.filter((w) => w.includes('config.'))).toEqual([])`
- `it('only references mirrored context keys')`: every match of `/gitTreeCompare\.cfg\.([\w.]+)/g` is a `setting` in `MIRRORED_SETTINGS`.

- [ ] **Step 4: Run the tests to verify they fail**

Run: `npm test`
Expected: FAIL. `contextKeys.test.ts` cannot resolve `./contextKeys`; the manifest test lists every clause that still reads `config.`.

- [ ] **Step 5: Implement `src/contextKeys.ts`** with the Interfaces above. `contextKeyEntries` returns entries in `MIRRORED_SETTINGS` order, value `read(setting) ?? fallback`.

- [ ] **Step 6: Rewrite the `when` clauses in `package.json`**: replace every `config.` with `gitTreeCompare.cfg.` (for example `config.gitTreeCompare.diffMode == full` → `gitTreeCompare.cfg.gitTreeCompare.diffMode == full`). Change nothing else in those clauses.

- [ ] **Step 7: Wire it into `activate` in `src/extension.ts`**, immediately after the output channel is created and before any tree view: a local `syncConfigContextKeys()` that calls `commands.executeCommand('setContext', key, value)` for each entry of `contextKeyEntries((s) => workspace.getConfiguration().get(s))`. Call it once, and push `workspace.onDidChangeConfiguration(e => { if (affectsMirroredSetting((s) => e.affectsConfiguration(s))) { syncConfigContextKeys(); } })` onto `disposables`.

- [ ] **Step 8: Run tests, type-check and build**

Run: `npm test && npx tsc -p . --noEmit && npm run compile`
Expected: all tests pass, `tsc` prints nothing, webpack compiles without errors.

- [ ] **Step 9: Commit**

```bash
git add package.json package-lock.json vitest.config.mts .vscodeignore src/contextKeys.ts src/contextKeys.test.ts src/manifest.test.ts src/extension.ts
git commit -m "fix(views): mirror settings into context keys so rscode shows the panel"
```

---

### Task 2: Open All Changes as one diff tab per file

**Files:**
- Create: `src/openAll.ts`, `src/openAll.test.ts`
- Modify: `src/treeProvider.ts` (`openAllChanges`, currently around line 2332)

**Interfaces:**
- Consumes: `GitTreeCompareProvider.doOpenChanges(comparison, srcAbsPath, dstAbsPath, status, showOptions)` (existing, `src/treeProvider.ts`).
- Produces (in `src/openAll.ts`, no `vscode` import): `OPEN_ALL_CONFIRM_THRESHOLD = 20`; `needsOpenAllConfirmation(fileCount: number): boolean`.

- [ ] **Step 1: Write the failing tests in `src/openAll.test.ts`**

```ts
import { describe, expect, it } from 'vitest';
import { needsOpenAllConfirmation } from './openAll';

describe('needsOpenAllConfirmation', () => {
  it('does not ask for 20 files', () => { expect(needsOpenAllConfirmation(20)).toBe(false); });
  it('asks for 21 files', () => { expect(needsOpenAllConfirmation(21)).toBe(true); });
  it('does not ask for 0 files', () => { expect(needsOpenAllConfirmation(0)).toBe(false); });
});
```

- [ ] **Step 2: Run to verify it fails**

Run: `npx vitest run src/openAll.test.ts`
Expected: FAIL, cannot resolve `./openAll`.

- [ ] **Step 3: Implement `src/openAll.ts`** (`fileCount > OPEN_ALL_CONFIRM_THRESHOLD`).

- [ ] **Step 4: Rewrite `openAllChanges`** in `src/treeProvider.ts`. Keep its signature and the `resolveComparison` / `withinFolder` lines. Collect `comparison.iterFiles(withinFolder)` into an array; return if empty. If `needsOpenAllConfirmation(files.length)`, show `window.showWarningMessage(\`Open ${files.length} diff tabs?\`, { modal: true }, 'Open')` and return unless the answer is `'Open'`. Then for each file `await this.doOpenChanges(comparison, file.srcAbsPath, file.dstAbsPath, file.status, { preview: false })`. Keep the existing try/catch, log and error message (`'Opening all changes failed'`). Remove the `vscode.changes` call and the `resources` array.

- [ ] **Step 5: Verify**

Run: `npm test && npx tsc -p . --noEmit && npm run compile && rg -n "vscode\.changes|_workbench" src`
Expected: tests pass, no type errors, webpack compiles, and `rg` prints nothing.

- [ ] **Step 6: Commit**

```bash
git add src/openAll.ts src/openAll.test.ts src/treeProvider.ts
git commit -m "fix(diff): open one diff tab per file since rscode has no multi-diff editor"
```

---

### Task 3: Upgrade jschardet to the 0BSD release

**Files:**
- Create: `src/git/encoding.test.ts`
- Modify: `package.json`, `package-lock.json`, `src/git/encoding.ts` (only if the build needs it)
- Delete: `src/git/typings/jschardet.d.ts` (4.x ships its own types at `build/index.d.ts`)

**Interfaces:**
- Consumes: `detectEncoding(buffer: Buffer): string | null` from `src/git/encoding.ts` (unchanged).

- [ ] **Step 1: Write characterization tests in `src/git/encoding.test.ts`, on jschardet 3.0.0**
  - UTF-8 BOM (`EF BB BF` + `"hello"`) → `'utf8'`
  - UTF-16 BE BOM (`FE FF` + any bytes) → `'utf16be'`
  - plain ASCII `"just some ascii text"` → `null` (ascii is ignored)
  - Windows-1252: `Buffer.from('Café crème brûlée, naïve façade à la française. '.repeat(8), 'latin1')` → the value 3.0.0 returns. Run once, read the actual value, and write it into the assertion.

- [ ] **Step 2: Run to confirm they pass on 3.0.0**

Run: `npx vitest run src/git/encoding.test.ts`
Expected: PASS (these pin today's behaviour; the upgrade must keep them green).

- [ ] **Step 3: Upgrade**

```bash
npm install jschardet@^4.1.0
git rm src/git/typings/jschardet.d.ts
```

- [ ] **Step 4: Verify behaviour, types, build and licence**

Run: `npm test && npx tsc -p . --noEmit && npm run compile && npm ls jschardet && jq -r '.license' node_modules/jschardet/package.json`
Expected: tests pass (same Windows-1252 answer), no type errors, webpack compiles, `jschardet@4.1.x`, `0BSD`. If `tsc` reports a type mismatch at `jschardet.detect`, adapt only `src/git/encoding.ts` to the shipped types.

- [ ] **Step 5: Commit**

```bash
git add package.json package-lock.json src/git/encoding.test.ts src/git/encoding.ts src/git/typings
git commit -m "build(deps): upgrade jschardet to 4.x for its 0bsd licence"
```

---

### Task 4: New identity, README and GTC icon

**Files:**
- Create: `src/identity.test.ts`
- Modify: `package.json` (`name`, `displayName`, `publisher`, `version`, `description`, `repository`, `bugs`, `homepage` if present), `README.md`, `CHANGELOG.md`, `resources/logo.svg`, `resources/logo.png`
- Delete: `resources/README`

- [ ] **Step 1: Write the failing test in `src/identity.test.ts`** (reads `package.json` and the file system with `node:fs`)

```ts
it('publishes under the fork identity', () => {
  expect(manifest).toMatchObject({
    name: 'rscode-git-tree-compare',
    displayName: 'Git Tree Compare for RSCode',
    publisher: 'troglodyte',
    version: '0.1.0',
    repository: { url: 'https://github.com/troglodyte/rscode-git-tree-compare.git' },
  });
});
it('ships no third-party artwork credit file', () => {
  expect(existsSync('resources/README')).toBe(false);
});
it('keeps the upstream licence notices', () => {
  expect(readFileSync('LICENSE', 'utf8')).toContain('Copyright (c) 2017 Maik Riechert');
  expect(existsSync('ThirdPartyNotices.txt')).toBe(true);
});
```

- [ ] **Step 2: Run to verify it fails**

Run: `npx vitest run src/identity.test.ts`
Expected: FAIL on the identity fields and on `resources/README` existing.

- [ ] **Step 3: Update `package.json`** to the Global Constraints values. Set `description` to `Compare your working tree or worktree against a branch in a folder tree. Built for RSCode.` Point `bugs`/`homepage`, if present, at the fork. Leave `contributes`, `engines` and command ids (`gitTreeCompare.*`) unchanged.

- [ ] **Step 4: Replace the icon.** Write `resources/logo.svg`: 24×24 viewBox, a rounded square outline and the letters `GTC`, all `currentColor`, no other colours. Render the PNG:

```bash
rsvg-convert -w 128 -h 128 --background-color=#1e1e1e resources/logo.svg -o resources/logo.png
git rm resources/README
```

Check that `resources/logo.png` is 128×128 (`sips -g pixelWidth -g pixelHeight resources/logo.png`) and that the letters are readable. If they render black on the dark background, give `rsvg-convert` a stylesheet that sets `color: #ffffff`.

- [ ] **Step 5: Rewrite the top of `README.md`**: title `Git Tree Compare for RSCode`. First paragraph: what it does, that it's built for RSCode and may not behave as expected in other editors, and a credit line linking `https://github.com/letmaik/vscode-git-tree-compare` and its author Maik Riechert. Below that, a short "Differences from the original" list: panel visibility fixed for RSCode; Open All Changes opens one tab per file and asks above 20; new icon. Keep the original feature docs below, but remove the screenshots that show the tree icon, and the Microsoft Marketplace badge if there is one.

- [ ] **Step 6: Add a `0.1.0` entry at the top of `CHANGELOG.md`** listing the same three differences plus the jschardet upgrade.

- [ ] **Step 7: Verify**

Run: `npm test && npx tsc -p . --noEmit && npm run compile`
Expected: all pass.

- [ ] **Step 8: Commit**

```bash
git add -A package.json README.md CHANGELOG.md resources src/identity.test.ts
git commit -m "feat(package): rebrand as git tree compare for rscode with gtc icon"
```

---

### Task 5: Package, install in RSCode and verify by hand

**Files:** none changed unless a check fails (then fix in the owning task's files and re-run its tests).

- [ ] **Step 1: Package**

Run: `npx vsce package`
Expected: `DONE Packaged: …/rscode-git-tree-compare-0.1.0.vsix`. Then `unzip -l rscode-git-tree-compare-0.1.0.vsix | rg -n "src/|docs/|test"` prints nothing.

- [ ] **Step 2: Swap the installed extension**

```bash
"/Applications/RSCode.app/Contents/Resources/app/bin/code" --uninstall-extension letmaik.git-tree-compare
"/Applications/RSCode.app/Contents/Resources/app/bin/code" --install-extension rscode-git-tree-compare-0.1.0.vsix
```

- [ ] **Step 3: The user checks in RSCode** (reload the window first, with a worktree of a real repo open) and reports each item:
  1. The GTC icon is in the activity bar and opens the panel.
  2. **Change Base…** → `master` lists the branch's changed files.
  3. The `…` menu shows **Switch to Full Diff**. After switching, it shows **Switch to Merge Diff** (Review Focus 1).
  4. Setting `gitTreeCompare.showCheckboxes` to true in settings shows checkboxes and the hide-checked menu items without a reload.
  5. Clicking a modified file opens a diff, an added file opens the file, and a deleted file opens the base version.
  6. **Open All Changes** opens one tab per file. On a branch with more than 20 changed files it asks first (Review Focus 3, 4).
  7. **Change Worktree…** lists the other worktrees and switches the tree.
  8. **Compare GitHub Pull Request…** either works or fails with a clear error. If sign-in fails, record it for the follow-up that hides the command (spec: "hidden rather than fixed").

- [ ] **Step 4: Publishing handoff (not executed by the implementer).** Tell the user the remaining steps. These are theirs: create an Open VSX account, sign the publisher agreement, create the `troglodyte` namespace and an access token. Publishing is `npx ovsx publish rscode-git-tree-compare-0.1.0.vsix -p <token>`, run only on the user's explicit go-ahead.
