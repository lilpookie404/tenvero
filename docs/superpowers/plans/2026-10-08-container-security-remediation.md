# Container Security Remediation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the production web and API images pass the existing HIGH/CRITICAL Trivy gate without weakening the gate or changing runtime behavior.

**Architecture:** Keep the pinned Node 24.18.0 Bookworm-slim base and refresh only the OS packages in each published runtime stage. Build output, non-root users, health checks, package contents, and the GitHub scan policy remain unchanged. The existing container workflow is the acceptance test: it builds both runtime targets and scans them with `ignore-unfixed: true` at HIGH and CRITICAL severity.

**Tech Stack:** Docker BuildKit, Node.js 24.18.0, Debian Bookworm slim, GitHub Actions, Trivy.

**Spec:** Container CI failure on commit `2820179` (Trivy reports fixed Debian CVEs in the API runtime image).

## Global Constraints

- Keep `NODE_VERSION=24.18.0`, pnpm 11.21.0, and Debian-slim runtime images.
- Do not add dependencies, credentials, registries, deployment behavior, or cloud resources.
- Do not reduce Trivy severity, ignore fixed vulnerabilities, or add vulnerability suppressions.
- Preserve production-only output, the `node` runtime user, health checks, and exposed ports.
- Change only published runtime stages; build-only stages are outside the shipped image surface.

## Review Focus

- API runtime image: its fixed HIGH/CRITICAL Debian CVEs must be absent after the package refresh.
- Web runtime image: it must receive the same remediation, since its scan runs only after the API scan succeeds.
- Image behavior: both runtime commands, ports, health checks, and non-root users must remain unchanged.
- CI policy: Trivy must continue to fail on fixed HIGH/CRITICAL OS and library vulnerabilities.

---

### Task 1: Refresh published Debian runtime packages and prove the gate

**Files:**

- Modify: `apps/api/Dockerfile:43-56`
- Modify: `apps/web/Dockerfile:35-49`
- Verify: `.github/workflows/containers.yml`

**Interfaces:**

- Consumes: `node:${NODE_VERSION}-bookworm-slim` as the runtime base in each Dockerfile.
- Produces: `tenvero-api:ci` and `tenvero-web:ci` images with current Bookworm security packages, retaining their existing runtime interfaces.

- [ ] **Step 1: Reproduce the current production-image scan locally**

Run the same two `docker build --pull --no-cache --target runtime` commands used by `.github/workflows/containers.yml`, then scan both tags with the workflow's Trivy version and flags. `--pull --no-cache` makes the local result comparable to GitHub's clean runner.

Expected: the API scan reports fixed HIGH/CRITICAL Debian package findings before the change; record the affected package names and fixed versions.

- [ ] **Step 2: Refresh OS packages in `apps/api/Dockerfile`'s `runtime` stage**

Immediately before the existing npm-removal command at line 47, add one `RUN` layer that performs `apt-get update`, upgrades installed packages without recommends, and removes `/var/lib/apt/lists/*`. Do not change the runtime user, copied artifacts, health check, or command.

- [ ] **Step 3: Apply the identical runtime-stage package refresh in `apps/web/Dockerfile`**

Immediately before the existing npm-removal command at line 41, add the same package-refresh operation. Do not alter build stages or Next.js standalone output.

- [ ] **Step 4: Rebuild and scan both images**

Run the workflow-equivalent `docker build --pull --no-cache` builds and Trivy scans with `ignore-unfixed: true`, `vuln-type: os,library`, and `severity: HIGH,CRITICAL`.

Expected: both scans exit 0; inspect that the images still report `node` as their configured user and retain their existing health checks.

- [ ] **Step 5: Run the full repository check and container workflow**

Run: `pnpm check`.

Push the branch and confirm the existing `Containers` workflow passes without editing `.github/workflows/containers.yml`.

Expected: Quality, Integration, Infrastructure, Security, and Containers are all green for the same commit.

- [ ] **Step 6: Commit**

```bash
git add apps/api/Dockerfile apps/web/Dockerfile
git commit -m "fix: refresh production runtime packages"
```

## Self-Review

- Spec coverage: Task 1 fixes the reported fixed OS CVEs in the API image and proactively covers the web image before its blocked scan runs.
- Scope: no Docker workflow policy, dependency, deployment, or application-code changes are proposed.
- Interfaces: the two existing image tags and their run commands remain unchanged.
- Review focus: rebuild/scan verifies both vulnerabilities and unchanged runtime metadata; the existing GitHub job provides the authoritative clean-environment check.
