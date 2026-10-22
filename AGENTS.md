# Tenvero session guide

Follow the global engineering instructions in `~/.codex/AGENTS.md`. This file
only adds repository-specific continuity rules.

## Start every session here

Before planning or changing Tenvero, read these files in order:

1. `docs/context/STATE.md` — current checkpoint, verification evidence, and blockers.
2. `docs/context/PROJECT.md` — verified architecture, product boundaries, and source-of-truth links.
3. `docs/context/DECISIONS.md` — confirmed decisions and proposals that must not be mistaken for decisions.
4. The relevant README, ADR, runbook, and package-level instructions (including `apps/web/AGENTS.md` for web work).

Then inspect `git status --short` and verify any state that could have changed
(for example, CI, dependencies, or an environment).

## Keep the context durable

- Update `STATE.md` after meaningful work starts or finishes, a verification
  result changes, a blocker is found or cleared, a branch/working-tree state
  materially changes, or before handing a session off. Record commands and
  outcomes, not assumptions.
- Update `PROJECT.md` only when a durable, verified product fact, system
  boundary, setup instruction, or repository structure changes. Keep future
  design and uncertainty explicitly labelled.
- Update `DECISIONS.md` when a durable architectural or product choice is
  confirmed. Record the known rationale and alternatives; keep proposals and
  unknown history separate rather than reconstructing it from memory.

## Handoff and roadmap workflow

At a handoff, refresh `STATE.md`, cross-check it against the working tree and
the relevant source files, and link new decisions or documentation. Do not use
old plans or earlier chat claims as implementation evidence.

There is intentionally no `ROADMAP.md` yet. When roadmap work is explicitly
requested, first reconcile the three context files with the product
specification and current code, then create a separately reviewed roadmap.
Do not infer requirements from unavailable past attachments.
