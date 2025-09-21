# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

StoreKit is a frontend data management library for React and React Native applications, providing CRUD operations, version control, and reactive state management. The project is structured as a monorepo with three main packages:

- `packages/storekit/` - Core data management library with TypeScript
- `packages/web-dev/` - Next.js development tool for monitoring data changes
- `packages/example/` - Example implementations (empty currently)

## Development Commands

### StoreKit Package
- Build: Use `bun` as the runtime - no specific build command needed
- The package uses `"module": "src/index.ts"` for direct TypeScript consumption

### Web-dev Package
- Development: `cd packages/web-dev && npm run dev` (uses Next.js with Turbopack)
- Build: `cd packages/web-dev && npm run build`
- Lint: `cd packages/web-dev && npm run lint` (uses Biome)
- Format: `cd packages/web-dev && npm run format` (uses Biome)

## Architecture

### Core StoreKit System
- **StoreKit**: Factory class for creating instances and managing plugins
- **StoreKitInstance**: Main data store with LRU cache, commit history, and batched notifications
- **proxyState**: Valtio integration for reactive UI updates with field-level subscriptions
- **Plugin System**: Extensible architecture supporting devtools and persistence plugins

### Data Structure
Each data item follows this structure:
```ts
type StoreKitItem<T> = {
  id: string;
  name?: string;
  data: T;
  createdTs: number;
  updatedTs: number;
  commits: Commit<T>[];
};
```

### Key Features
- **Batched Updates**: Uses microtasks to batch multiple updates and reduce re-renders
- **Version Control**: Maintains commit history for rollback functionality
- **LRU Cache**: Automatic memory management with configurable limits
- **Reactive State**: Valtio-powered field-level reactivity for React components
- **Plugin Architecture**: Devtools and persistence capabilities

### Technology Stack
- **StoreKit**: Bun + TypeScript, uses Valtio for reactive state
- **Web-dev**: Next.js 15 with Turbopack, TailwindCSS 4, Biome for linting/formatting
- **Communication**: Socket.io for real-time devtools integration (TODO implementation)

## TODO Implementation Tasks
The README specifies these pending implementations:
- Socket.io WebSocket server in web-dev for local debugging
- Complete devtools plugin to send real-time data changes via socket
- Web-dev UI for displaying data change logs with filtering by name/id
- Display panel for persisted data content