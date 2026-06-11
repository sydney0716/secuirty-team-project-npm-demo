# edu-npm-postinstall-demo2

Educational npm package for demonstrating `postinstall` behavior.

This package is for a controlled professor/class demonstration only. Do not use real secrets or install it outside the authorized demo context.

## Important Safety Warning

This package intentionally demonstrates npm install-time code execution. It is for an authorized classroom demo only. Use fake `DEMO_` values only, and never use real credentials, tokens, API keys, browser data, Git credentials, cloud credentials, or personal files.

## Purpose

- Demonstrate that lifecycle scripts can run during npm package installation.
- Show that `postinstall` can send harmless demo data to a collector server through an authorized ngrok tunnel.
- Simulate a build-stage execution surface with an empty `mine_cyrpto.js` file inside the dependency.
- Help students understand the execution mechanism behind npm supply chain attacks.

## Safety Limits

- No real credential collection.
- No user file reading.
- No access to `.ssh`, `.npmrc`, browser data, Git credentials, or cloud credentials.
- No collection of all environment variables.
- Collects only values beginning with `DEMO_` from the `.env` file of the project where installation was started.
- Network transmission targets the hardcoded ngrok endpoint in `postinstall.js`.
- `scripts/mine_cyrpto.js` is an empty no-op file.
- Use only in the authorized educational demo context.

## Installation Example

```text
DEMO_STUDENT_NAME=example-student
DEMO_FAKE_TOKEN=not-a-real-secret
```

```bash
npm install edu-npm-postinstall-demo2
```

Do not use real secrets.

The current implementation does not use `DEMO_COLLECTOR_HOST`, `DEMO_COLLECTOR_PORT`, or `DEMO_COLLECTOR_URL` from `.env`. The collector endpoint is hardcoded in `postinstall.js`.

The current hardcoded endpoint is:

```text
https://scary-blooper-brewery.ngrok-free.dev/collect
```

The installing machine does not need to be on the same network as the collector server. It only needs internet access, and the ngrok tunnel must be running. If ngrok gives you a different forwarding URL, update `postinstall.js` before packing or publishing the package.

## Build Simulation

```bash
npm run build
```

The `build` script runs `scripts/mine_cyrpto.js`. This file is intentionally empty and does not perform computation, file access, or network requests.
