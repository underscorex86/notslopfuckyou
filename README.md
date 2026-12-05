# notslopfuckyou

A modular, event-driven, zero-dependency personal guidance application with a
classic desktop experience.

You press a button. It tells you what to do.

## ✨ Features

- 🧠 **Weighted multi-strategy recommendation engine** with pluggable strategies
- 🔁 **Authoritative session state machine** with enforced transitions
- 🖥️ **Classic window chrome**, hand-drawn, identical on every platform
- 🔀 **Dual runtime**: one implementation in Python, one in Node.js, selected automatically
- 🗂️ **Cross-platform critical directory resolution** (Windows, macOS, Linux, Android, BSD)
- 🧩 **Dependency injection container** with cycle detection (two of them)
- 📡 **Domain event bus** with wildcard subscriptions and an audit trail
- 🌍 **Localisation-ready** message catalog shared by both runtimes
- 🚩 **Feature flags**
- 🎮 **Integrated recreation module**
- 📦 **Zero dependencies.** No `pip install`. No `npm install`. No build step. No binaries.

## 🚀 Quick start

You need **either** [Python](https://www.python.org/) 3.8+ **or**
[Node.js](https://nodejs.org/) 18+. Whichever you already have is fine.

| Platform | How to start                                  |
| -------- | --------------------------------------------- |
| Windows  | Double-click `Start.bat`                      |
| macOS    | Double-click `Start.command`, or `sh start.sh` |
| Linux    | `sh start.sh`                                 |

The launcher picks a runtime for you:

1. **Python with tkinter found** → the application opens as real desktop windows.
2. **Otherwise, Node.js found** → the application opens in its own window using
   an installed Chromium-based browser in app mode (no tabs, no address bar).
3. **Neither found** → the launcher tells you what to install.

The application starts without a console window. To close it, use the **x**
in its title bar (or Alt+F4). Closing the window ends the process in both
runtimes; nothing is left running in the background.

The launchers are short plain-text scripts and can be read in full before
running. They do not download or install anything.

### Starting a runtime directly

```
python -m app                  # Python runtime
node node/server/index.js      # Node runtime
```

To make the launcher use a specific runtime, set `APP_RUNTIME` to `python` or `node`.

> **Linux note:** some distributions package Tk separately
> (`sudo apt install python3-tk`). Without it the launcher simply uses Node.

## ⚙️ Configuration

Both runtimes read the same files. Defaults live in
[`config/default.json`](config/default.json). To override a value, create
`config/local.json` with only the keys you want to change.

| Option                          | Default    | Description                                             |
| ------------------------------- | ---------- | ------------------------------------------------------- |
| `guidance.strategies.*.weight`  | `0.5`      | Relative weight of each recommendation strategy.        |
| `ui.acknowledgementDelayMs`     | `1500`     | Pause before the system prompt is shown.                |
| `ui.recreationLaunchDelayMs`    | `1800`     | Pause before the recreation module opens.               |
| `ui.windowChrome`               | `auto`     | Python only. `classic`, `native` or `auto`.             |
| `recreation.rows/cols/mines`    | `9/9/10`   | Recreation module board parameters.                     |
| `recreation.winUrl`             | *(a link)* | Address shown after winning.                            |
| `nodeRuntime.port`              | `9898`     | Node only. Local port; walks upward if in use.          |

## 🔒 Safety

The application **never deletes, modifies or opens any file on your system**,
regardless of how any prompt is answered. The critical directory resolver
produces a display label and nothing else.

- The only files read are this project's own configuration, locale and
  client files.
- The Node runtime additionally checks whether a supported browser exists at
  a handful of well-known locations, and listens on `127.0.0.1` only.
- Neither runtime makes outbound network requests or collects telemetry.
  The link shown after winning is opened by your browser, and only if you
  click it.

## 🏗️ Architecture

See [ARCHITECTURE.md](ARCHITECTURE.md) and the decision records in
[`docs/adr`](docs/adr).

## 🧪 Tests

```
python -m unittest discover -s tests     # Python runtime
node --test                              # Node runtime
```

Both use the test runner built into their language. No dependencies here either.

## 🤝 Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## 📄 License

[AGPL-3.0-or-later](LICENSE)
