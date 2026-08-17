# Contributor notes for agents

## Layout

Application code lives under `src`. Tests sit beside the module they cover and
use the same filename with a `.test.ts` suffix.

## Conventions

Two-space indentation. Named exports over default exports. Keep functions short
enough to read without scrolling.

Types belong in the module that owns them. Do not add a shared `types.ts` unless
two unrelated modules genuinely need the same shape.

## Before opening a pull request

Run `npm run typecheck` and `npm test`. Both should be quiet. If a test is
failing for reasons unrelated to the change, say so in the description rather
than skipping it.

Ask before adding a dependency. Most of what gets proposed is a few lines of
code we would rather own.

## Commit messages

Explain why the change was made. The diff already shows what changed.
