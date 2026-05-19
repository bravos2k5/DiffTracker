# Diff Tracker — AI Agent Integration Guide

This document describes how AI agents (Kilo code, Cursor, Copilot, etc.) can
programmatically control Diff Tracker to enable automated recording followed
by **manual review** by the user through Diff Tracker's rich UI.

## Principle

> **AI Agent controls recording lifecycle. User controls review decisions.**

- AI Agent starts/stops recording via the public API.
- Diff Tracker auto-detects changes and shows them (decorations, tree view, CodeLens, WebView).
- The user manually reviews changes and clicks **Revert** / **Keep** buttons.
- No automatic approve/reject from the agent side.

## Quick Start

```typescript
// 1. Get the extension
const dt = vscode.extensions.getExtension('Wizyoung.diff-tracker');
if (!dt) {
  // Diff Tracker is not installed
  return;
}

// 2. Activate and obtain the public API
const api = await dt.activate();

// 3. Start recording (silent = no notification popup)
api.startRecording({ silent: true });
```

## Typical AI Agent Workflow

```typescript
// Step 1: Start recording with silent mode
api.startRecording({ silent: true });

// Step 2: Wait for baseline to be ready
api.onDidChangeBaselineState((state) => {
  if (state === 'ready') {
    // Step 3: AI agent makes code edits
    // ... apply WorkspaceEdits, create/delete files, etc.
    // Diff Tracker auto-detects all changes.
  }
});

// Step 4: User manually reviews via Diff Tracker UI
//   - Clicks files in the "Change Recording" tree view
//   - Views diffs in WebView / Inline / Side-by-Side
//   - Clicks Revert (↩) or Keep (✓) per block or file

// Step 5: When user is done, agent stops recording
api.stopRecording({ silent: true });
```

## API Reference

### Lifecycle Methods

#### `startRecording(options?: ApiOptions): void`

Captures a baseline snapshot of workspace files and enables file watching.
Changes made after this call are tracked automatically.

```typescript
// With notification popup (default)
api.startRecording();

// Silent — no popup
api.startRecording({ silent: true });
```

#### `stopRecording(options?: ApiOptions): void`

Stops recording. Already-detected changes remain visible until cleared.

```typescript
api.stopRecording({ silent: true });
```

#### `isRecording(): boolean`

Returns `true` if recording is currently active.

### Query Methods

#### `getBaselineState(): 'idle' | 'building' | 'ready'`

- `'idle'` — not recording
- `'building'` — snapshot being captured
- `'ready'` — baseline ready, tracking changes

AI agents should wait for `'ready'` before applying code edits.

#### `getTrackedChanges(): FileDiff[]`

Returns all files with detected changes (sorted most-recent first).

```typescript
const changes = api.getTrackedChanges();
changes.forEach(change => {
  console.log(`${change.filePath} (${change.changes.length} diffs)`);
});
```

#### `getChangeBlocks(filePath: string): ChangeBlock[]`

Returns change blocks for a specific file. Each block groups related
line changes together (added, modified, or deleted blocks).

```typescript
const blocks = api.getChangeBlocks('/path/to/file.ts');
blocks.forEach(block => {
  console.log(`${block.type} block at lines ${block.startLine}-${block.endLine}`);
});
```

### Events

#### `onDidChangeRecordingState: Event<boolean>`

Fires when recording starts (`true`) or stops (`false`).

#### `onDidTrackChanges: Event<TrackChangesEvent>`

Fires when tracked changes are added, removed, or updated.

```typescript
api.onDidTrackChanges((event) => {
  console.log('Changed files:', event.changedFiles);
  console.log('Removed files:', event.removedFiles);
});
```

#### `onDidChangeBaselineState: Event<'idle' | 'building' | 'ready'>`

Fires when the baseline state changes. Use this to know when it's safe
to start making edits.

```typescript
api.onDidChangeBaselineState((state) => {
  if (state === 'ready') {
    // Baseline captured — safe to edit
  }
});
```

## Types

```typescript
interface FileDiff {
  filePath: string;
  fileName: string;
  originalContent: string;
  currentContent: string;
  isDeleted: boolean;
  changes: Diff.Change[];
  timestamp: Date;
}

interface ChangeBlock {
  blockId: string;
  blockIndex: number;
  startLine: number;
  endLine: number;
  type: 'added' | 'modified' | 'deleted';
  changes: LineChange[];
}

interface LineChange {
  lineNumber: number;
  type: 'added' | 'deleted' | 'modified' | 'unchanged';
  originalLineNumber?: number;
  oldText?: string;
  newText?: string;
}

interface TrackChangesEvent {
  changedFiles: string[];
  removedFiles: string[];
  fullRefresh: boolean;
  baselineChanged: boolean;
}

interface ApiOptions {
  silent?: boolean;
}
```

## FAQ

### Q: Can the AI agent approve/reject changes automatically?

No — the API is intentionally limited to recording lifecycle and read-only
queries. Approve/reject decisions are made by the **user** via Diff Tracker's UI
(CodeLens buttons, WebView toolbar, tree view context menu). This keeps the
review workflow human-in-the-loop.

### Q: What happens if `startRecording` is called while already recording?

The current recording session is reset: baseline is rebuilt from scratch,
previously tracked changes are cleared. This is equivalent to clicking
"Start Recording" in the UI.

### Q: Does the API require Diff Tracker to be visible?

No — the API works regardless of whether Diff Tracker's sidebar is open.
The user can open the sidebar later to review changes.

### Q: Can I include this as a rule in my AI agent config?

Yes. Add this to your agent rules:

```
When making code changes, before editing:
1. Call `vscode.extensions.getExtension('Wizyoung.diff-tracker').activate()` to get the API
2. Call `api.startRecording({ silent: true })`
3. Wait for `onDidChangeBaselineState` to fire `'ready'`
4. Proceed with code edits
5. After all edits are complete, call `api.stopRecording({ silent: true })`

User will review changes manually via Diff Tracker UI.
```
