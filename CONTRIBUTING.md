# Contributing

Thank you for your interest in contributing.

## Ground rules

1. **No dependencies.** Not runtime, not development. If a change needs a
   package, the change needs rethinking.
1. **Both runtimes, every time.** A behaviour change that lands in `app/`
   without its counterpart in `node/` (or the reverse) will not be merged.
2. **No build step.**
3. **No filesystem access** outside reading this project's own configuration
   and locale files. This is non-negotiable.
4. **No network access.**
5. **The session service owns the flow.** New steps are added to
   `SessionStateMachine` first and rendered by the presenter second.
6. **Copy lives in the message catalog**, not in code.
7. **The domain never imports tkinter.**

## Workflow

1. Open an issue describing the change before starting anything substantial.
2. Significant design choices get an ADR in `docs/adr`.
3. Add or update tests in both suites. Run `python -m unittest discover -s tests`
   and `node --test`.
4. Update `CHANGELOG.md`.
5. Keep pull requests focused on one concern.

## Style

- Python: four spaces, double quotes, type hints on public functions.
- JavaScript: two spaces, single quotes, semicolons. Server code is CommonJS,
  client code is native ES modules.
- Lines up to 100 characters.
- Comments explain why, not what.

## License

By contributing you agree that your contributions are licensed under
AGPL-3.0-or-later.
