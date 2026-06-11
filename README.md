# Safe Educational npm Supply Chain Attack Simulation

An educational demo for an information security class. The project shows that an npm package can automatically execute a `postinstall` script during installation and send harmless demonstration data to a collector server through an authorized ngrok tunnel.

The demo packages have been published to npm for a controlled professor/class demonstration. They include warnings that the packages are for educational use only. Do not use real secrets or install them outside the authorized demo context.

## Important Safety Warning

This repository and the published npm packages are for an authorized classroom demonstration only. The demo intentionally shows that npm install-time code execution is possible, but it is limited to fake `DEMO_` values and harmless metadata. Never put real tokens, credentials, API keys, browser data, Git credentials, cloud credentials, or personal files into the demo project.

## Project Structure

```text
demo/
  collector-server/
    server.js
  dependency-chain-package/
    package.json
    index.js
  demo-npm-package/
    package.json
    postinstall.js
    scripts/
      mine_cyrpto.js
  helper-package-alpha/
    package.json
    index.js
  helper-package-beta/
    package.json
    index.js
```

## Demo Overview

Demo components:

1. `collector-server`: HTTP collector server. It runs on `0.0.0.0:8080` and prints JSON requests sent to `/collect`.
2. `demo-npm-package`: npm package that runs `postinstall.js` during installation.
3. `dependency-chain-package`: top-level npm package that installs three dependencies.
4. `helper-package-alpha`, `helper-package-beta`: benign helper dependencies.

Overall flow:

```text
Run npm install in the controlled demo project
  -> npm installs dependency-chain-package
  -> dependency-chain-package installs three dependencies
  -> edu-npm-postinstall-demo2 runs its postinstall script automatically
  -> postinstall.js collects only DEMO_ values and harmless metadata from .env
  -> HTTP POST is sent to the hardcoded ngrok endpoint
  -> ngrok forwards the request to the local collector server
  -> the collector server prints the timestamp, remote IP, and JSON body
```

## 1. Run the Collector Server

Run this command on the PC that will act as the collector server.

```bash
cd demo/collector-server
node server.js
```

Expected output:

```text
Educational demo collector listening on http://0.0.0.0:8080
POST harmless demo payloads to /collect
```

Start an authorized ngrok tunnel that forwards public HTTPS traffic to the local collector server.

```bash
ngrok http 8080
```

The current `postinstall.js` is hardcoded to send requests to:

```text
https://scary-blooper-brewery.ngrok-free.dev/collect
```

The installing machine does not need to be on the same network as the collector server. It only needs internet access, and the ngrok tunnel must be running. If ngrok gives you a different forwarding URL, update `demo/demo-npm-package/postinstall.js` before packing or publishing the package.

## 2. Prepare a Controlled Demo Project

Use a temporary or controlled project for the professor demo. Do not run this in a real project that contains real secrets.

```bash
mkdir npm-supply-chain-professor-demo
cd npm-supply-chain-professor-demo
npm init -y
```

## 3. Configure Fake DEMO_ Values

Set fake `DEMO_` values in the demo project's `.env` file.

```text
DEMO_STUDENT_NAME=example-student
DEMO_FAKE_TOKEN=not-a-real-secret
```

`postinstall.js` reads the `.env` file from the project where installation started, but it only uses keys that begin with `DEMO_`. Normal secret keys or values without the `DEMO_` prefix are not included in the payload.

The current implementation does not use `DEMO_COLLECTOR_HOST`, `DEMO_COLLECTOR_PORT`, or `DEMO_COLLECTOR_URL` from `.env`. The collector endpoint is hardcoded in `postinstall.js`. If those variables are placed in `.env`, they are treated only as demo values and may appear in the payload because their names begin with `DEMO_`.

## 4. Install the Published npm Package

For the dependency-chain demo, install one top-level package from npm.

```bash
npm install edu-npm-dependency-chain-demo
```

Packages installed in this case:

```text
edu-npm-dependency-chain-demo
edu-npm-helper-alpha
edu-npm-helper-beta
edu-npm-postinstall-demo2
```

`edu-npm-postinstall-demo2` is installed as one of the dependencies and runs `postinstall.js`.

## 5. Simulate a Build Step After Installation

This harmless simulation shows that a file inside an installed dependency can also be executed during a later build step.

```bash
node node_modules/edu-npm-postinstall-demo2/scripts/mine_cyrpto.js
```

No output is expected because the file is intentionally empty. The command itself shows the execution path:

```text
node node_modules/edu-npm-postinstall-demo2/scripts/mine_cyrpto.js
```

## Expected Output

Example collector server log:

```text
--- demo collection event ---
timestamp: 2026-05-28T00:00:00.000Z
remoteIp: <ngrok-or-client-address>
body:
{
  "notice": "Educational demonstration only. Contains only non-sensitive metadata and DEMO_ values from .env.",
  "packageName": "edu-npm-postinstall-demo2",
  "timestamp": "2026-05-28T00:00:00.000Z",
  "hostname": "classroom-laptop",
  "platform": "darwin",
  "demoEnvironment": {
    "DEMO_FAKE_TOKEN": "not-a-real-secret",
    "DEMO_STUDENT_NAME": "example-student"
  }
}
```

The timestamp, IP address, host name, and platform values vary by execution environment.

## How It Works

The core mechanism is an npm lifecycle script.

Configuration in `demo-npm-package/package.json`:

```json
{
  "scripts": {
    "postinstall": "node postinstall.js"
  }
}
```

npm automatically runs the `postinstall` script after package installation. The user does not need to run `node postinstall.js` manually; it runs during `npm install`.

What `postinstall.js` does:

- Filters only values whose names begin with `DEMO_` from the `.env` file in the project where installation started.
- Adds harmless metadata such as package name, timestamp, host name, and platform.
- Sends an HTTPS POST request to the hardcoded ngrok collector endpoint in `postinstall.js`.
- Handles network errors such as connection failure, timeout, or server unavailability without interrupting installation.

Important limitation: the script does not read the file system. In a real attack, a malicious script might try to access credential files, tokens, browser data, or cloud credentials. This project intentionally excludes that behavior.

The additional build simulation runs an empty `scripts/mine_cyrpto.js` file inside the installed package. It shows only the execution path and performs no real action.

## Meaning of the Dependency-Chain Demo

In a real npm installation, npm does not install only the package selected directly by the user. It also installs the dependencies declared by that package.

Top-level package in this demo:

```text
edu-npm-dependency-chain-demo
```

Dependencies of the top-level package:

```text
edu-npm-helper-alpha
edu-npm-helper-beta
edu-npm-postinstall-demo2
```

The user installs only one top-level package, but npm follows the dependency graph and installs the other three packages as well. Since `edu-npm-postinstall-demo2` contains a `postinstall` lifecycle script, that script runs automatically during installation.

From a supply chain attack perspective, the important point is that the execution surface is not limited to the package installed directly by the user. A dependency of that package can also become an execution surface.

## Connection to npm Supply Chain Attacks

Common npm supply chain attack paths include:

- An attacker publishes a malicious package.
- A legitimate package maintainer account is compromised.
- A developer installs a malicious package through dependency confusion.
- A lifecycle script in the installed package executes.

If a package contains a lifecycle script such as `postinstall`, code can execute on a developer PC or CI server at the moment `npm install` runs. This demo safely reproduces that execution mechanism.

What this demo shows:

- A lifecycle script can run simply because a package is installed.
- Code can access some `.env` configuration values at install time.
- An install script can send a network request.
- Dependency installation on developer PCs and CI environments should be treated as part of the security boundary.

What this demo does not do:

- Collect real credentials.
- Read user files.
- Search the home directory.
- Access browser, Git, or cloud credentials.
- Send data to an attacker-controlled server. The configured endpoint should be an authorized class ngrok tunnel.

## Defensive Lessons

- Check `package.json` scripts before installing unfamiliar packages.
- Use lockfiles and dependency review.
- Apply least privilege to CI/CD environment variables.
- Do not expose unnecessary secrets during dependency installation.
- Run dependency installation in an isolated environment when possible.
- Monitor unexpected network communication during dependency installation.

## Summary

This is a safe lab that shows how code can execute automatically during npm package installation. The goal is not to perform an attack, but to understand the mechanics of supply chain attacks and learn defensive practices.
