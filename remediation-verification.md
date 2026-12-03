# tar CVE remediation verification

Runtime: Node v24.22.2, activated from `.nvmrc` using `nvm install`,
`nvm use`, and `corepack enable`. Initial active Node was v24.22.3.
Commands used the checked-in Yarn 4.18.1 binary because the Corepack
download endpoint is blocked in this environment.

## Dependency changes

`yarn set resolution tar npm:8.0.5` failed with `Invalid descriptor (tar)`.
The approved fallback, `yarn set resolution 'tar@npm:^7.5.13' npm:8.0.5`,
replaced tar 7.5.22 and removed its unused dependencies. The existing
manifest tar selector is retained because it selects the descriptor overridden
in the lockfile; it is not the installed version. This lockfile resolution
survives immutable installation, but must be reapplied if that lock entry is
deleted or refreshed. No dependency versions or lock entries were edited by hand.

Compatibility testing found that node-gyp 13.1.0's download path expects
`tar.extract()` to return a writable stream. tar 8 instead accepts `input`
and returns a Promise. A Yarn-managed node-gyp patch passes the pipeline's
async iterable to `input`, preserving streaming, error propagation and the
existing checksum transform. The patch was generated with `yarn patch` and
`yarn patch-commit -s`, and installed with `yarn set resolution`.

The first immutable install passed. An intermediate immutable install after
patch-commit failed with YN0028 because the new patch needed a lock entry.
After Yarn generated that entry, the final immutable install passed. This
intermediate failure is retained here; verification was not uninterrupted.

## Production audit

Re-ran `yarn npm audit --recursive --environment production --json > yarn-audit-known-issues`.
The complete response contains six remaining records: one pre-existing
OpenTelemetry vulnerability and five unchanged deprecations. Exit status 1
reflects these unrelated findings. All 20 previous tar advisory IDs/GHSA URLs
are absent, and no tar finding remains. Recursive `yarn why tar --json`
confirms that the patched node-gyp resolves only tar 8.0.5.

This covers CVE-2026-140230, CVE-2026-140231, CVE-2026-140234,
CVE-2026-140235, CVE-2026-140236, CVE-2026-140237, CVE-2026-140238,
CVE-2026-140239, CVE-2026-140240, CVE-2026-140241, CVE-2026-140242,
CVE-2026-140244, CVE-2026-140245, CVE-2026-140246, CVE-2026-140247,
CVE-2026-140248, CVE-2026-140249, CVE-2026-140250, CVE-2026-140251,
and CVE-2026-140252. Unlike the plan's earlier snapshot (18 advisories),
the checked-in baseline audit included all 20 grouped tar advisories.

## Verification and limits

- Sass compilation, lint, all 280 unit tests, and Playwright TypeScript checking passed.
- Dockerfile-derived `setup` retains its pre-existing failure: nested Yarn
  attempts a blocked Corepack download. Direct Sass compilation passes.
  No Docker build was run; no build/compile script exists.
- Actual node-gyp installation of a local Node 24.22.2 header archive passed.
  A mocked download of that same archive through the patched node-gyp install
  function passed streaming extraction and SHA-256 verification.
- Native `@parcel/watcher` loading, Sass execution and esbuild TypeScript
  transformation passed. Full source native rebuilds were unavailable because
  make and a C++ compiler are absent; macOS-only fsevents cannot run on Linux.
- The first local extraction probe encountered an inherited `/opt/app/.pnp.cjs`
  filesystem hook incompatibility. Repeating with `NODE_OPTIONS` unset passed.
- Accessibility checks lack an installed Chrome/Chromium browser. Smoke,
  functional and integration checks lack deployment/authentication prerequisites.
  These remain unavailable, as in the plan, and are not reported as passes.

The grouped production findings are removed and the passing baseline checks
have no regression. Full environment-dependent verification remains incomplete.
