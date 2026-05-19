/**
 * Implementation of the DiffTrackerApi.
 *
 * A thin wrapper around the DiffTracker core that exposes the lifecycle
 * and query methods defined in the public API interface.
 */

import * as vscode from 'vscode';
import {
    DiffTrackerApi,
    ApiOptions,
    FileDiff,
    ChangeBlock,
    TrackChangesEvent
} from './api';
import { DiffTracker } from './diffTracker';

export class DiffTrackerApiImpl implements DiffTrackerApi {
    public readonly onDidChangeRecordingState: vscode.Event<boolean>;
    public readonly onDidTrackChanges: vscode.Event<TrackChangesEvent>;
    public readonly onDidChangeBaselineState: vscode.Event<'idle' | 'building' | 'ready'>;

    constructor(private diffTracker: DiffTracker) {
        // Wire up events from the core tracker
        this.onDidChangeRecordingState = diffTracker.onDidChangeRecordingState;
        this.onDidTrackChanges = diffTracker.onDidTrackChanges;
        this.onDidChangeBaselineState = diffTracker.onDidChangeBaselineState;
    }

    // ---- Lifecycle ----

    public startRecording(options?: ApiOptions): void {
        this.diffTracker.startRecording();

        if (!options?.silent) {
            vscode.window.showInformationMessage('Diff Tracker: Recording started');
        }
    }

    public stopRecording(options?: ApiOptions): void {
        this.diffTracker.stopRecording();

        if (!options?.silent) {
            vscode.window.showInformationMessage('Diff Tracker: Recording stopped');
        }
    }

    public isRecording(): boolean {
        return this.diffTracker.getIsRecording();
    }

    // ---- Queries ----

    public getBaselineState(): 'idle' | 'building' | 'ready' {
        return this.diffTracker.getBaselineState();
    }

    public getTrackedChanges(): FileDiff[] {
        return this.diffTracker.getTrackedChanges() as FileDiff[];
    }

    public getChangeBlocks(filePath: string): ChangeBlock[] {
        return this.diffTracker.getChangeBlocks(filePath) as ChangeBlock[];
    }
}
