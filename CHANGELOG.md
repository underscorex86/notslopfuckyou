# Changelog

All notable changes to this project are documented in this file.
The format is based on Keep a Changelog and the project follows Semantic Versioning.

## [1.1.0] - 2026-12-05
### Added
- **Node runtime restored** alongside the Python runtime (see ADR-0006). The
  launcher uses Python when it is installed and Node otherwise.
- Node runtime opens in its own app-mode window and ends itself when that
  window is closed.
- Winning or losing the recreation module now returns to the start. Winning
  shows a link.
- `Start.command` for macOS.
- Alt+F4 closes the application in the Python runtime.
### Changed
- The application starts without a console window on Windows.
- Locale files moved to `locales/` so both runtimes read the same copy.
- Launchers detach from the terminal on Linux and macOS.

## [1.0.0] - 2026-12-05
### Changed
- **Breaking:** the application is now a native desktop program (see ADR-0004).
  The browser client and the local HTTP server are gone. The domain layer was
  ported as-is.
- Status bar copy reviewed and shortened.
### Removed
- Reflection window. Completion can be reported immediately (see ADR-0005).
- Session identifier in the status bar.
- Decorative taskbar and clock; the operating system already provides both.

## [0.9.4] - 2026-12-03
### Fixed
- Reflection window tolerance was applied twice on slow machines.
- Title bar could be dragged fully off-screen.

## [0.9.3] - 2026-11-29
### Changed
- Confirm dialog now focuses "No" by default, matching platform convention.
### Fixed
- Recreation window timer kept running after the window was closed.

## [0.9.2] - 2026-11-25
### Fixed
- Client recovers automatically when the server is restarted mid-session.

## [0.9.1] - 2026-11-22
### Fixed
- First reveal in the recreation module could still detonate in a corner cell.

## [0.9.0] - 2026-11-20
### Added
- Recreation module.
- `recreationModule` feature flag.
### Changed
- Accepting the system prompt now transitions to `RECREATION` instead of `IDLE`.

## [0.8.3] - 2026-11-16
### Fixed
- Stray timers firing against a stale state. All delays now go through `TimerRegistry`.

## [0.8.0] - 2026-11-11
### Added
- Cross-platform critical directory resolution (macOS, Linux, Android, BSD).
### Changed
- System prompt copy is now templated with the resolved directory label.

## [0.7.0] - 2026-11-06
### Removed
- Virtual DOM layer. Replaced with a 40-line element factory.
### Changed
- Period-accurate window chrome, taskbar and clock.

## [0.6.1] - 2026-11-03
### Removed
- Remote feature flag provider. The application must work offline.

## [0.6.0] - 2026-11-01
### Added
- Feature flags.
- Message catalog; all flow copy moved out of domain code.

## [0.5.1] - 2026-10-29
### Removed
- Decorator-based dependency injection (reverted, see ADR-0001).

## [0.5.0] - 2026-10-28
### Added
- Dependency injection container.
- Domain event bus and audit subscriber.

## [0.4.0] - 2026-10-26
### Changed
- Session flow moved out of the interface layer (see ADR-0001).
### Removed
- File-backed session store.

## [0.3.3] - 2026-10-24
### Changed
- Recommendation engine v3: plain weighted selection (see ADR-0002).
- Randomness now comes from a CSPRNG.

## [0.3.0] - 2026-10-22
### Added
- Reflection window (see ADR-0003).
- Completion acknowledgement.

## [0.2.0] - 2026-10-20
### Added
- Second recommendation outcome.
- Recommendation engine v2 (Markov chain).

## [0.1.0] - 2026-10-19
### Added
- Initial release. One button, one outcome.
