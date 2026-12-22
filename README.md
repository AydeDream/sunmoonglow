# SunMoonGlow (日月同辉)

An all-in-one personal workbench and AI-assisted reading & knowledge library plugin for Obsidian (Desktop, iPad, and Mobile).

## Features

- **Flow Workbench (心流工作台)**: Daily/weekly/monthly task management, Eisenhower Quadrant (四象限法), quick memos, focus timer, creative writing studio, and activity heatmap.
- **Wisdom Library (智慧书房)**: Import local EPUB, Word (`.docx`), PDF, TXT, HTML, and Markdown books for structured reading, bookmarks, highlights, and notes.
- **Vault Notes Integration (个人笔记库)**: Browse your existing Obsidian Markdown notes in Grid, List, Database Table, and Status Kanban views, with optional AI-assisted Q&A referencing your notes and books.
- **Cross-Platform**: Designed for Desktop, iPad (portrait & landscape), and Mobile.

## Free vs Pro

SunMoonGlow follows a **Freemium** model:

- **Free Forever**:
  - Flow Workbench core: Home dashboard (daily/weekly/monthly tasks, quick memos, focus timer, activity heatmap), Plan management, Creative Studio, Trash.
  - Wisdom Library: Import and AI-dissect up to **2 books** free (full-text reader, key points, skills, bookmarks, highlights, and notes).
- **Pro License (Optional Upgrade)**:
  - Unlimited book imports & AI-assisted book dissections.
  - 8-Thinker AI Roundtable discussions.
  - Vault Notes AI Knowledge Base (Database Table, Status Kanban, AI Q&A).
  - Eisenhower Quadrant matrix.

## Network & Privacy Disclosure

All core workbench, task, plan, and local reading features work **100% offline** with data stored locally in your Obsidian vault.

Optional external network requests are only made when you explicitly use the corresponding features:

1. **Weather Widget**: Queries [Open-Meteo](https://open-meteo.com/) to display local weather when enabled in settings.
2. **AI Features (Optional)**: When you configure your own API key (e.g., OpenAI-compatible provider, DeepSeek, Kimi, Doubao) or a local Ollama endpoint in settings, prompts and selected note/book snippets are sent directly from your device to your configured AI endpoint. This plugin does not proxy or collect your notes.
3. **Pro License Activation (Optional)**: Only contacted (`https://psytt.cn`) when a user voluntarily enters a Pro license key to activate Pro features.

## Installation

### Via Obsidian Community Plugins (Recommended)
1. Open **Settings → Community plugins** in Obsidian.
2. Search for **SunMoonGlow** and click **Install**, then **Enable**.

### Via BRAT (Beta / Pre-release)
1. Install the **BRAT** plugin from Obsidian Community Plugins.
2. Open BRAT settings → **Add Beta plugin** → paste this GitHub repository URL.

## Development

```bash
npm install
npm run check
npm run build
```

Production build outputs `main.js`, `styles.css`, and a ready-to-upload `release-assets/` folder containing `main.js`, `manifest.json`, and `styles.css`.

## License

MIT License. See [LICENSE](./LICENSE).
