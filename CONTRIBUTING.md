# Contributing to the Nue2 fork

This repository is the maintained fork `tad17/nue2` of `nuejs/nue`. Read
[AGENTS.md](AGENTS.md) before changing framework code.

## Setup

```sh
git clone https://github.com/tad17/nue2.git
cd nue2
bun install
```

Requires Bun `>= 1.4.4` (the root test scripts use `--isolate`).

## Workflow

1. Branch from `master` — it is the authoritative branch.
2. Keep changes small and verify against the source, not old Nue 2.x notes.
3. Add or update tests for behavior changes.
4. Run the relevant tests, then the full suite:

```sh
bun test packages/nuekit/test
bun test
```

5. Open a pull request against `master`.

## Code rules

- Nue is DOM-first. Do not introduce a virtual DOM, hooks, refs, or
  React/Vue-style lifecycles.
- Prefer standard browser APIs, flat DOM, and existing Nue mechanisms.
- Check call sites and tests before changing behavior.
- Follow the existing style: 2 spaces, single quotes, no semicolons, ESM.
- `.editorconfig` and `.prettierrc.yaml` define formatting.
- Use paths relative to the repository root in docs and skills. Do not hardcode
  drive letters or machine-specific checkout paths.

## Windows notes

This fork carries Windows fixes that upstream does not:

- paths are normalized to `/` at input boundaries;
- `fswatch` ignores editor `.TMP` files and handles `ENOENT -4058`;
- the tokenizer keeps already self-closing `/>` tags unchanged.

Do not "fix" these again without a reproducing test. When touching file-system
code, run the suite on Windows as well as Linux.

## Templates and docs

- Starter templates live in `packages/templates`; update the zips when changing
  a template.
- Website/docs content lives in `packages/www`.
- CLI/docs drift is a bug: if behavior changes, update the matching docs.
- Package names and the npm publishing checklist are in [PUBLISHING.md](PUBLISHING.md).

## License

By contributing you agree that your changes are licensed under the MIT License.
