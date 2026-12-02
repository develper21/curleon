# Curleon

Curleon is an Electron-based desktop AI assistant for real-time contextual help during interviews, meetings, presentations, and everyday on-screen work. It supports screen and audio capture, cloud AI providers, and an offline local inference mode.

> **Platform support:** Automated builds and releases currently target **Linux** (`AppImage`) and **Windows** (`Squirrel` installer). The bundled local inference runtime (`llama.cpp` / `whisper.cpp`) provides binaries for Windows (x64) and macOS; on Linux, the Electron app and cloud providers run normally.

## Screenshots

| Home Screen | Session Screen |
| :---: | :---: |
| ![Curleon Home Screen](public/home-screen.png) | ![Curleon Session Screen](public/session-screen.png) |

## Features

- **Real-time AI assistance** with contextual screen and audio capture during active sessions.
- **Local AI mode** powered by `llama.cpp` (Qwen GGUF presets and custom models) and `whisper.cpp` (Tiny, Base, and Small English models).
- **Cloud provider support** with bring-your-own-key (BYOK) configuration stored locally.
- **Session tools** including customizable system prompts, conversation history, system tray integration, and global keyboard shortcuts.
- **Resume context** by importing a PDF resume (up to 10 MB) during onboarding.
- **Automated CI/CD** via GitHub Actions for building and releasing Linux and Windows installers.

## Requirements

- Node.js (v20+) and npm
- Linux (x64) or Windows (x64)
- Internet access for installing npm packages and downloading AI models/runtime binaries
- Screen recording and microphone permissions where required by your operating system

Local language and Whisper models can require significant disk space and RAM. Choose a model size that fits your hardware.

## Getting started

```bash
git clone https://github.com/develper21/curleon.git
cd curleon
npm install
npm start
```

To run the desktop app from an existing checkout, use `npm start`.

## Using the app

1. Launch Curleon and complete onboarding.
2. Optionally import your resume PDF and configure your assistant preferences.
3. Choose either a cloud provider (with your own API key) or a local language + Whisper model.
4. Grant screen capture and microphone permissions when prompted.
5. Start a session and use the header or tray controls to access the assistant, context, history, settings, and help views.

## Local AI and privacy

- In **local mode**, inference and speech transcription run on your machine using downloaded runtime binaries and models.
- Configuration, credentials, models, and session history are stored locally in your OS config directory (`~/.config/curleon-config` on Linux, `%APPDATA%\curleon-config` on Windows).
- Screen and audio content is sensitive. In cloud mode, session context is sent only to the provider you configured. Review [SECURITY.md](SECURITY.md) for full details and delete stored history whenever it is no longer needed.

## Development, packaging, and releases

```bash
npm start       # Start Curleon in development
npm run package # Package the app with Electron Forge
npm run make    # Build platform installers (AppImage / Squirrel)
```

Curleon uses GitHub Actions workflows for automation:

- **Build Pipeline** (`.github/workflows/build.yml`): Runs on pushes and pull requests to `main`, building Linux and Windows installers.
- **Release Pipeline** (`.github/workflows/release.yml`): Automatically triggers after a successful build on `main` (or via tag push / manual dispatch) to tag the version and publish a GitHub Release with installers.

## Contributing & Security

- Read [CONTRIBUTING.md](CONTRIBUTING.md) for setup, code style, and pull request guidelines.
- Read [SECURITY.md](SECURITY.md) for vulnerability reporting and secret-handling rules.

## License

Curleon is licensed under the **GNU General Public License v3.0 (GPL-3.0)**. See [LICENSE](LICENSE) for the full license text.
