import { playerStore } from '#lib/stores/player.svelte';
import { queueStore } from '#lib/stores/queue.svelte';
import type { Playlist, SongTrack } from '#lib/types';

export interface CarRidePrefs {
	includeLiked: boolean;
	excludedPlaylistIds: string[];
	shuffle: boolean;
}

export interface CarRidePlaylist extends Playlist {
	tracks: SongTrack[];
}

const STORAGE_KEY = 'villu_car_mode_prefs';

const DEFAULT_PREFS: CarRidePrefs = {
	includeLiked: true,
	excludedPlaylistIds: [],
	shuffle: false
};

class CarRideStore {
	private _prefs = $state<CarRidePrefs>({ ...DEFAULT_PREFS });
	private _likedTracks = $state<SongTrack[]>([]);
	private _playlists = $state<CarRidePlaylist[]>([]);
	private _addedFromSearch = $state<SongTrack[]>([]);
	private _sourceByVideoId = $state<Map<string, string>>(new Map());
	private _isLoading = $state<boolean>(false);
	private _isActive = $state<boolean>(false);
	private _hasLoaded = $state<boolean>(false);
	private _prefsLoaded = false;

	public get prefs(): CarRidePrefs {
		return this._prefs;
	}
	public get likedTracks(): SongTrack[] {
		return this._likedTracks;
	}
	public get playlists(): CarRidePlaylist[] {
		return this._playlists;
	}
	public get isLoading(): boolean {
		return this._isLoading;
	}
	public get isActive(): boolean {
		return this._isActive;
	}
	public get hasLoaded(): boolean {
		return this._hasLoaded;
	}

	public get activePool(): SongTrack[] {
		return this.buildPool().tracks;
	}

	public get totalRawCount(): number {
		let total = this._prefs.includeLiked ? this._likedTracks.length : 0;
		const excluded = new Set(this._prefs.excludedPlaylistIds);
		for (const pl of this._playlists) {
			if (!excluded.has(pl.id)) {
				total += pl.tracks.length;
			}
		}
		return total;
	}

	public get includedPlaylistCount(): number {
		const excluded = new Set(this._prefs.excludedPlaylistIds);
		return this._playlists.filter((pl) => !excluded.has(pl.id)).length;
	}

	public getSourceLabel(videoId?: string | null): string {
		if (!videoId) return 'Car Mode';
		return this._sourceByVideoId.get(videoId) || 'Car Mode';
	}

	public isPlaylistIncluded(playlistId: string): boolean {
		return !this._prefs.excludedPlaylistIds.includes(playlistId);
	}

	public loadPrefs() {
		if (this._prefsLoaded || typeof window === 'undefined') return;
		this._prefsLoaded = true;
		try {
			const raw = localStorage.getItem(STORAGE_KEY);
			if (!raw) return;
			const parsed = JSON.parse(raw);
			this._prefs = {
				includeLiked: typeof parsed.includeLiked === 'boolean' ? parsed.includeLiked : true,
				excludedPlaylistIds: Array.isArray(parsed.excludedPlaylistIds)
					? parsed.excludedPlaylistIds.filter((id: unknown): id is string => typeof id === 'string')
					: [],
				shuffle: typeof parsed.shuffle === 'boolean' ? parsed.shuffle : false
			};
		} catch {}
	}

	private savePrefs() {
		if (typeof window === 'undefined') return;
		try {
			localStorage.setItem(STORAGE_KEY, JSON.stringify(this._prefs));
		} catch {}
	}

	private buildPool(): { tracks: SongTrack[]; sourceMap: Map<string, string> } {
		const seen = new Set<string>();
		const tracks: SongTrack[] = [];
		const sourceMap = new Map<string, string>();
		const excluded = new Set(this._prefs.excludedPlaylistIds);

		if (this._prefs.includeLiked) {
			for (const track of this._likedTracks) {
				if (!seen.has(track.videoId)) {
					seen.add(track.videoId);
					tracks.push(track);
					sourceMap.set(track.videoId, 'Liked Songs');
				}
			}
		}

		for (const pl of this._playlists) {
			if (excluded.has(pl.id)) continue;
			for (const track of pl.tracks) {
				if (!seen.has(track.videoId)) {
					seen.add(track.videoId);
					tracks.push(track);
					sourceMap.set(track.videoId, pl.name);
				}
			}
		}

		for (const track of this._addedFromSearch) {
			if (!seen.has(track.videoId)) {
				seen.add(track.videoId);
				tracks.push(track);
				sourceMap.set(track.videoId, 'Added to queue');
			}
		}

		return { tracks, sourceMap };
	}

	public async loadSources(): Promise<void> {
		this.loadPrefs();
		this._isLoading = true;
		try {
			const res = await fetch('/api/car-ride');
			if (res.ok) {
				const data = (await res.json()) as {
					likedTracks: SongTrack[];
					playlists: CarRidePlaylist[];
				};
				this._likedTracks = Array.isArray(data.likedTracks) ? data.likedTracks : [];
				this._playlists = Array.isArray(data.playlists) ? data.playlists : [];
				this._sourceByVideoId = this.buildPool().sourceMap;
				this._hasLoaded = true;
			}
		} catch (err) {
			console.warn('Car Mode library load failed:', err);
		} finally {
			this._isLoading = false;
		}
	}

	/**
	 * Enters Car Mode, fetches Liked + Playlists, and auto-starts playback immediately.
	 */
	public async enterAndAutoStart(): Promise<void> {
		this.loadPrefs();
		playerStore.init();
		playerStore.setCarMode(true);
		queueStore.setLoopMode('all');

		const alreadyActive = this._isActive && queueStore.tracks.length > 0;
		this._isActive = true;

		if (alreadyActive) {
			// Refresh source data quietly without interrupting the current drive
			queueStore.setShuffle(this._prefs.shuffle);
			await this.loadSources();
			if (!playerStore.isPlaying) {
				await playerStore.resume();
			}
			return;
		}

		this._addedFromSearch = [];
		await this.loadSources();
		queueStore.setShuffle(this._prefs.shuffle);

		const { tracks, sourceMap } = this.buildPool();
		this._sourceByVideoId = sourceMap;

		if (tracks.length === 0) {
			queueStore.setTracks([], 0);
			return;
		}

		const startIdx = this._prefs.shuffle ? Math.floor(Math.random() * tracks.length) : 0;
		await playerStore.playTrack(tracks[startIdx], tracks, startIdx, { disableRadio: true });
	}

	public exitCarMode() {
		this._isActive = false;
		playerStore.setCarMode(false);
	}

	public async toggleIncludeLiked() {
		this._prefs = { ...this._prefs, includeLiked: !this._prefs.includeLiked };
		this.savePrefs();
		await this.syncLiveQueue();
	}

	public async togglePlaylist(playlistId: string) {
		const isExcluded = this._prefs.excludedPlaylistIds.includes(playlistId);
		const excludedPlaylistIds = isExcluded
			? this._prefs.excludedPlaylistIds.filter((id) => id !== playlistId)
			: [...this._prefs.excludedPlaylistIds, playlistId];

		this._prefs = { ...this._prefs, excludedPlaylistIds };
		this.savePrefs();
		await this.syncLiveQueue();
	}

	public async selectAllPlaylists() {
		this._prefs = { ...this._prefs, excludedPlaylistIds: [] };
		this.savePrefs();
		await this.syncLiveQueue();
	}

	public async excludeAllPlaylists() {
		this._prefs = {
			...this._prefs,
			excludedPlaylistIds: this._playlists.map((pl) => pl.id)
		};
		this.savePrefs();
		await this.syncLiveQueue();
	}

	public toggleShuffle() {
		this.setShuffle(!this._prefs.shuffle);
	}

	public setShuffle(enabled: boolean) {
		this._prefs = { ...this._prefs, shuffle: enabled };
		this.savePrefs();
		if (this._isActive) {
			queueStore.setShuffle(enabled);
		}
	}

	public async addSearchTrackToQueue(track: SongTrack): Promise<'added' | 'playing'> {
		if (!this._addedFromSearch.some((t) => t.videoId === track.videoId)) {
			this._addedFromSearch = [...this._addedFromSearch, track];
		}
		if (!this._sourceByVideoId.has(track.videoId)) {
			const nextMap = new Map(this._sourceByVideoId);
			nextMap.set(track.videoId, 'Added to queue');
			this._sourceByVideoId = nextMap;
		}

		queueStore.setLoopMode('all');

		if (queueStore.tracks.length === 0) {
			await playerStore.playTrack(track, [track], 0, { disableRadio: true });
			return 'playing';
		}

		queueStore.addToQueue(track);
		return 'added';
	}

	private async syncLiveQueue() {
		const { tracks, sourceMap } = this.buildPool();
		this._sourceByVideoId = sourceMap;

		if (!this._isActive) return;

		if (tracks.length === 0) {
			playerStore.pause();
			queueStore.setTracks([], 0);
			return;
		}

		const currentId = playerStore.currentTrack?.videoId;
		const preservedIdx = queueStore.replaceTracksPreservingCurrent(tracks, currentId);
		queueStore.setLoopMode('all');
		queueStore.setShuffle(this._prefs.shuffle);

		if (preservedIdx === -1) {
			const nextIdx = this._prefs.shuffle ? Math.floor(Math.random() * tracks.length) : 0;
			await playerStore.playIndex(nextIdx);
		}
	}
}

export const carRideStore = new CarRideStore();
