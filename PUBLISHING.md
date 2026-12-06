# Publishing

The packages are prepared for packing (`exports`, `files`, `engines`, `repository`,
per-package tests), but **the npm names are not all available**. Check this before
publishing.

## Name status

| Package | npm status |
| --- | --- |
| `nue3-kit` | free |
| `nuedom` | taken upstream (`0.1.0`) |
| `nuemark` | taken upstream (`0.7.0`) |
| `nue-glow` | taken upstream (`0.2.5`) |
| `nue-edgeserver` | taken upstream (`0.1.0`) |
| `nuestate` | taken upstream (`0.1.1`) |
| `nueyaml` | taken upstream (`0.1.0`) |

Publishing an existing name/version will fail with `403 Forbidden` unless you own
the upstream npm package. There are two viable paths:

1. **Publish only `nue3-kit`.** It is free, but its dependencies still resolve to
   the upstream packages on npm, not to this fork's copies.
2. **Scope the fork packages** (recommended for a real fork), for example
   `@tad17/nuedom`, `@tad17/nuemark`, `@tad17/nue-glow`, `@tad17/nue-edgeserver`,
   `@tad17/nuestate`, `@tad17/nueyaml`, and `@tad17/nue3-kit`. This requires
   updating every import, dependency, `import.meta.resolve()` call, template
   server import, lockfile, and docs. The bin remains `nue3`.

Do not publish a scoped rename until existing projects that import the bare
package names have been migrated.

## Preflight

```sh
bun install --frozen-lockfile
bun test --isolate

# inspect tarball contents for every package
cd packages/nuedom && npm pack --dry-run --json
cd ../nueglow && npm pack --dry-run --json
# ...repeat for nuekit, nuemark, nueserver, nuestate, nueyaml
```

Then install the packed tarballs into a scratch project and verify:

```sh
nue3 -v
nue3 create minimal
nue3 build
nue3 preview
```

## Publish order

If the names are resolved, publish dependencies first:

1. `nueyaml`
2. `nue-glow`
3. `nuestate`
4. `nuedom`
5. `nuemark`
6. `nue-edgeserver`
7. `nue3-kit`

```sh
npm publish --access public
```

Use the same version for the whole fork release, and tag the repository
(`v3.0.0-beta-tad17`) after the last package is published.

## Versioning

`nue3-kit` is currently `3.0.0-beta-tad17`. Keep the `-tad17` prerelease suffix
until the fork's first stable release so it cannot be confused with upstream
Nue 3 builds.
