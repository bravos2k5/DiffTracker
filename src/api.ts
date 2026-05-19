/**
 * Public API for Diff Tracker VS Code extension.
 *
 * External extensions (AI agents like Kilo code, Cursor, Copilot, etc.) can
 * access this API via `vscode.extensions.getExtension('Wizyoung.diff-tracker')?.activate()`.
 *
 * The API is designed around the principle: **AI Agent controls recording lifecycle.
 * User controls review decisions (approve/reject) manually through Diff Tracker's UI.**
 */

import * as vscode from 'vscode';

// ---------------------------------------------------------------------------
// Re-export core types from diffTracker so consumers get type-safety
// ---------------------------------------------------------------------------

export interface FileDiff {
    filePath: string;
    fileName: string;
    originalContent: string;
    currentContent: string;
    isDeleted: boolean;
    changes: any[]; // Diff.Change[] from 'diff' package
    timestamp: Date;
}

export interface LineChange {
    lineNumber: number;
    type: 'added' | 'deleted' | 'modified' | 'unchanged';
    originalLineNumber?: number;
    oldText?: string;
    newText?: string;
    anchorLineNumber?: number;
    segmentId?: number;
}

export type InlineLineType = 'added' | 'deleted' | 'unchanged';

export interface InlineDiffView {
    content: string;
    lineTypes: InlineLineType[];
}

export interface ChangeBlock {
    blockId: string;
    blockIndex: number;
    startLine: number;
    endLine: number;
    type: 'added' | 'modified' | 'deleted';
    changes: LineChange[];
}

export interface TrackChangesEvent {
    changedFiles: string[];
    removedFiles: string[];
    fullRefresh: boolean;
    baselineChanged: boolean;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

/**
 * Options for API methods that may produce UI notifications.
 */
export interface ApiOptions {
    /**
     * When `true`, suppress `vscode.window.show*Message` popups.
     * Decorations, CodeLens, tree view, and WebView remain active so the
     * user can still review and approve/reject changes manually.
     *
     * @default false
     */
    silent?: boolean;
}

// ---------------------------------------------------------------------------
// Public API interface
// ---------------------------------------------------------------------------

/**
 * Public API exposed by Diff Tracker.
 *
 * Acquire via:
 * ```ts
 * const dt = vscode.extensions.getExtension('Wizyoung.diff-tracker');
 * const api: DiffTrackerApi = await dt.activate();
 * ```
 */
export interface DiffTrackerApi {
    // ---- Lifecycle ----

    /**
     * Start recording: captures a baseline snapshot of workspace files and
     * enables file watching.  Changes made after this call will be tracked.
     *
     * @param options.silent  Suppress the "Recording started" info popup.
     */
    startRecording(options?: ApiOptions): void;

    /**
     * Stop recording.  Already-detected changes remain visible in the UI
     * until the user clears them or the extension is deactivated.
     *
     * @param options.silent  Suppress the "Recording stopped" info popup.
     */
    stopRecording(options?: ApiOptions): void;

    /** Whether recording is currently active. */
    isRecording(): boolean;

    // ---- Queries ----

    /**
     * Baseline snapshot state:
     * - `'idle'`     – not recording
     * - `'building'` – baseline snapshot currently being captured
     * - `'ready'`    – baseline ready; changes are being tracked
     *
     * AI agents should wait for `'ready'` before applying code edits.
     */
    getBaselineState(): 'idle' | 'building' | 'ready';

    /** List all files with detected changes (sorted by most recent first). */
    getTrackedChanges(): FileDiff[];

    /**
     * Get the change blocks for a specific file.
     * Each block groups related `LineChange`s together (e.g. a block of
     * added, modified, or deleted lines).
     */
    getChangeBlocks(filePath: string): ChangeBlock[];

    // ---- Events ----

    /** Fires when recording is started or stopped. */
    readonly onDidChangeRecordingState: vscode.Event<boolean>;

    /** Fires when tracked changes are added, removed, or updated. */
    readonly onDidTrackChanges: vscode.Event<TrackChangesEvent>;

    /**
     * Fires when the baseline state transitions.
     * Subscribe to this and wait for `'ready'` before making code edits
     * that you want to be tracked.
     */
    readonly onDidChangeBaselineState: vscode.Event<'idle' | 'building' | 'ready'>;
}
