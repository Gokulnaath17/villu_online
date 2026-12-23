import type { DevChoice, SongTrack } from '#lib/types';

class DevChoiceStore {
	private _choice = $state<DevChoice | null>(null);
	private _isLoaded = $state(false);
	private _isSaving = $state(false);
	private _notice = $state<string | null>(null);
	private _noticeTimer: ReturnType<typeof setTimeout> | null = null;

	public get choice(): DevChoice | null {
		return this._choice;
	}
	public get isLoaded(): boolean {
		return this._isLoaded;
	}
	public get isSaving(): boolean {
		return this._isSaving;
	}
	public get notice(): string | null {
		return this._notice;
	}

	public isDevChoice(videoId: string): boolean {
		return this._choice?.track?.videoId === videoId;
	}

	public showNotice(message: string) {
		if (this._noticeTimer) clearTimeout(this._noticeTimer);
		this._notice = message;
		this._noticeTimer = setTimeout(() => {
			this._notice = null;
			this._noticeTimer = null;
		}, 2800);
	}

	public async load() {
		try {
			const res = await fetch('/api/dev-choice', { cache: 'no-store' });
			if (res.ok) {
				this._choice = (await res.json()) as DevChoice | null;
			}
		} catch (err) {
			console.warn('Load dev choice error:', err);
		} finally {
			this._isLoaded = true;
		}
	}

	public async setChoice(track: SongTrack, note?: string): Promise<boolean> {
		this._isSaving = true;
		try {
			const res = await fetch('/api/dev-choice', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ track, note })
			});
			if (!res.ok) {
				throw new Error('Could not update Developer\'s Choice');
			}
			this._choice = (await res.json()) as DevChoice;
			this.showNotice(`Set as Developer's Choice: ${track.title}`);
			return true;
		} catch (err) {
			console.warn('Set dev choice error:', err);
			this.showNotice("Could not save Developer's Choice");
			return false;
		} finally {
			this._isSaving = false;
		}
	}

	public async updateNote(note: string): Promise<boolean> {
		if (!this._choice) return false;
		return this.setChoice(this._choice.track, note);
	}

	public async clearChoice(): Promise<boolean> {
		this._isSaving = true;
		try {
			const res = await fetch('/api/dev-choice', { method: 'DELETE' });
			if (!res.ok) throw new Error('Could not clear Developer\'s Choice');
			this._choice = null;
			this.showNotice("Developer's Choice cleared");
			return true;
		} catch (err) {
			console.warn('Clear dev choice error:', err);
			this.showNotice("Could not clear Developer's Choice");
			return false;
		} finally {
			this._isSaving = false;
		}
	}
}

export const devChoiceStore = new DevChoiceStore();
