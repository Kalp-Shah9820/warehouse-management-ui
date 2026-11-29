# Warehouse Management UI

Web interface for a 5×5 warehouse grid: map, loading and unloading, shuttle, dashboard and
user administration.

- API repository: https://github.com/Kalp-Shah9820/warehouse-management-api
- Design and API reference: [DESIGN.md](DESIGN.md)
- How AI was used: [AI_USAGE.md](AI_USAGE.md)

## Status

Repository skeleton and design draft only. There is no application code yet, so there is
nothing to run.

## Requirements

- Node.js 22 (see `.nvmrc`)

## Get the code

```bash
git clone https://github.com/Kalp-Shah9820/warehouse-management-ui.git
cd warehouse-management-ui
```

## Planned

- Vite, React and TypeScript app with role-aware navigation
- Warehouse map that refreshes every 3 seconds, with load and unload dialogs
- Shuttle, dashboard and user administration pages
- Configuration through environment variables, listed in [.env.example](.env.example)
- Playwright browser tests
