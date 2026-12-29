import type { DevChoice, Playlist, SongTrack, UserSession } from '#lib/types';
import {
	PERSONAL_STORAGE_COVER,
	isB2TrackId,
	isValidTrackId,
	isYouTubeVideoId
} from '#lib/track-id';

// In-memory fallback for local dev without D1 binding
const memoryDb = {
	users: new Map<string, { id: string; email: string; name: string }>(),
	playlists: new Map<string, Playlist & { tracks: (SongTrack & { position: number })[] }>(),
	likedSongs: new Map<string, Set<string>>(), // userId -> Set of videoIds
	likedSongsDetails: new Map<string, SongTrack & { likedAt: number }>(),
	history: [] as { userId: string; track: SongTrack; playedAt: number }[],
	devChoice: null as DevChoice | null
};

export function isValidVideoId(id: unknown): id is string {
	return isYouTubeVideoId(id);
}

export function sanitizeTrack(track: any): SongTrack {
	if (!track || typeof track !== 'object') {
		throw new Error('Invalid track payload');
	}
	if (!isValidTrackId(track.videoId)) {
		throw new Error('Invalid videoId format');
	}
	const isB2 = isB2TrackId(track.videoId);
	const fallbackThumb = isB2
		? PERSONAL_STORAGE_COVER
		: `https://i.ytimg.com/vi/${track.videoId}/hqdefault.jpg`;
	return {
		videoId: track.videoId,
		title: String(track.title || 'Unknown Title').slice(0, 200),
		artist: String(track.artist || 'Unknown Artist').slice(0, 200),
		thumbnail: String(track.thumbnail || fallbackThumb).slice(0, 500),
		duration: Math.max(0, Math.min(86400, Number(track.duration) || 0)),
		album: track.album ? String(track.album).slice(0, 200) : undefined,
		source: isB2 ? 'b2' : 'youtube'
	};
}

export async function ensureUser(db: D1Database | undefined, user: UserSession): Promise<void> {
	if (db) {
		try {
			await db
				.prepare(
					'INSERT INTO users (id, username, email, name) VALUES (?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET name = excluded.name'
				)
				.bind(user.id, user.username, user.email || null, user.name || user.username)
				.run();
		} catch (err) {
			console.warn('ensureUser D1 error:', err);
		}
	} else {
		memoryDb.users.set(user.id, { id: user.id, email: user.email || user.username, name: user.name || user.username });
	}
}

// ─── Playlists ──────────────────────────────────────────────────────────────

export async function verifyPlaylistOwnership(
	db: D1Database | undefined,
	playlistId: string,
	userId: string
): Promise<boolean> {
	if (db) {
		try {
			const row = await db
				.prepare('SELECT 1 FROM playlists WHERE id = ? AND user_id = ?')
				.bind(playlistId, userId)
				.first();
			return !!row;
		} catch (err) {
			console.warn('verifyPlaylistOwnership D1 error:', err);
			return false;
		}
	}
	const pl = memoryDb.playlists.get(playlistId);
	return pl?.userId === userId;
}

export async function getUserPlaylists(db: D1Database | undefined, userId: string): Promise<Playlist[]> {
	if (db) {
		try {
			const { results } = await db
				.prepare(
					`SELECT p.id, p.user_id as userId, p.name, p.description, p.cover_url as coverUrl,
					        p.is_public as isPublic, p.created_at as createdAt, p.updated_at as updatedAt,
					        COUNT(pt.video_id) as tracksCount
					 FROM playlists p
					 LEFT JOIN playlist_tracks pt ON p.id = pt.playlist_id
					 WHERE p.user_id = ?
					 GROUP BY p.id
					 ORDER BY p.updated_at DESC`
				)
				.bind(userId)
				.all();
			return (results as any[]) || [];
		} catch (err) {
			console.warn('getUserPlaylists D1 error:', err);
			return [];
		}
	}

	// Memory fallback
	const userPlaylists: Playlist[] = [];
	for (const pl of memoryDb.playlists.values()) {
		if (pl.userId === userId) {
			userPlaylists.push({
				...pl,
				tracksCount: pl.tracks?.length || 0
			});
		}
	}
	return userPlaylists;
}

export async function getPlaylistById(
	db: D1Database | undefined,
	playlistId: string,
	requestingUserId?: string
): Promise<Playlist | null> {
	if (db) {
		try {
			const playlist = (await db
				.prepare(
					`SELECT id, user_id as userId, name, description, cover_url as coverUrl,
					        is_public as isPublic, created_at as createdAt, updated_at as updatedAt
					 FROM playlists WHERE id = ?`
				)
				.bind(playlistId)
				.first()) as any;

			if (!playlist) return null;

			// If requestingUserId is supplied, ensure user has authorization to view (owner or public)
			if (requestingUserId && playlist.userId !== requestingUserId && !playlist.isPublic) {
				return null;
			}

			const { results: tracks } = await db
				.prepare(
					`SELECT video_id as videoId, title, artist, thumbnail, duration, position
					 FROM playlist_tracks
					 WHERE playlist_id = ?
					 ORDER BY position ASC`
				)
				.bind(playlistId)
				.all();

			return {
				...playlist,
				tracks: (tracks as any[]) || [],
				tracksCount: tracks?.length || 0
			};
		} catch (err) {
			console.warn('getPlaylistById D1 error:', err);
			return null;
		}
	}

	const found = memoryDb.playlists.get(playlistId);
	if (!found) return null;
	if (requestingUserId && found.userId !== requestingUserId && !found.isPublic) {
		return null;
	}
	return {
		...found,
		tracksCount: found.tracks?.length || 0
	};
}

export async function createPlaylist(
	db: D1Database | undefined,
	userId: string,
	name: string,
	description?: string
): Promise<Playlist> {
	const id = crypto.randomUUID().slice(0, 12);
	const now = Math.floor(Date.now() / 1000);
	const cleanName = String(name || 'Untitled Playlist').trim().slice(0, 100);
	const cleanDesc = description ? String(description).trim().slice(0, 500) : '';

	if (db) {
		await db
			.prepare(
				'INSERT INTO playlists (id, user_id, name, description, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)'
			)
			.bind(id, userId, cleanName, cleanDesc, now, now)
			.run();
	} else {
		memoryDb.playlists.set(id, {
			id,
			userId,
			name: cleanName,
			description: cleanDesc,
			createdAt: now,
			updatedAt: now,
			tracks: []
		});
	}

	return {
		id,
		userId,
		name: cleanName,
		description: cleanDesc,
		createdAt: now,
		updatedAt: now,
		tracksCount: 0,
		tracks: []
	};
}

export async function addTrackToPlaylist(
	db: D1Database | undefined,
	playlistId: string,
	rawTrack: SongTrack
): Promise<void> {
	const track = sanitizeTrack(rawTrack);
	const now = Math.floor(Date.now() / 1000);

	if (db) {
		const maxPosRow = (await db
			.prepare('SELECT MAX(position) as maxPos FROM playlist_tracks WHERE playlist_id = ?')
			.bind(playlistId)
			.first()) as any;
		const nextPos = (maxPosRow?.maxPos ?? -1) + 1;

		await db
			.prepare(
				`INSERT INTO playlist_tracks (playlist_id, video_id, title, artist, thumbnail, duration, position, added_at)
				 VALUES (?, ?, ?, ?, ?, ?, ?, ?)
				 ON CONFLICT(playlist_id, video_id) DO UPDATE SET
				 title = excluded.title,
				 artist = excluded.artist,
				 thumbnail = excluded.thumbnail,
				 duration = excluded.duration`
			)
			.bind(playlistId, track.videoId, track.title, track.artist, track.thumbnail, track.duration, nextPos, now)
			.run();

		await db.prepare('UPDATE playlists SET updated_at = ? WHERE id = ?').bind(now, playlistId).run();
	} else {
		const pl = memoryDb.playlists.get(playlistId);
		if (pl) {
			if (!pl.tracks) pl.tracks = [];
			const exists = pl.tracks.find((t) => t.videoId === track.videoId);
			if (!exists) {
				pl.tracks.push({ ...track, position: pl.tracks.length });
			}
			pl.updatedAt = now;
		}
	}
}

export async function removeTrackFromPlaylist(
	db: D1Database | undefined,
	playlistId: string,
	videoId: string
): Promise<void> {
	if (!isValidTrackId(videoId)) {
		throw new Error('Invalid videoId');
	}

	if (db) {
		await db
			.prepare('DELETE FROM playlist_tracks WHERE playlist_id = ? AND video_id = ?')
			.bind(playlistId, videoId)
			.run();
	} else {
		const pl = memoryDb.playlists.get(playlistId);
		if (pl && pl.tracks) {
			pl.tracks = pl.tracks.filter((t) => t.videoId !== videoId) as any;
		}
	}
}

// ─── Liked Songs ────────────────────────────────────────────────────────────

export async function toggleLikeSong(
	db: D1Database | undefined,
	userId: string,
	rawTrack: SongTrack
): Promise<boolean> {
	const track = sanitizeTrack(rawTrack);
	const now = Math.floor(Date.now() / 1000);

	if (db) {
		const existing = await db
			.prepare('SELECT 1 FROM liked_songs WHERE user_id = ? AND video_id = ?')
			.bind(userId, track.videoId)
			.first();

		if (existing) {
			await db
				.prepare('DELETE FROM liked_songs WHERE user_id = ? AND video_id = ?')
				.bind(userId, track.videoId)
				.run();
			return false;
		} else {
			await db
				.prepare(
					'INSERT INTO liked_songs (user_id, video_id, title, artist, thumbnail, duration, liked_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
				)
				.bind(userId, track.videoId, track.title, track.artist, track.thumbnail, track.duration, now)
				.run();
			return true;
		}
	}

	let userLikes = memoryDb.likedSongs.get(userId);
	if (!userLikes) {
		userLikes = new Set<string>();
		memoryDb.likedSongs.set(userId, userLikes);
	}

	if (userLikes.has(track.videoId)) {
		userLikes.delete(track.videoId);
		return false;
	} else {
		userLikes.add(track.videoId);
		memoryDb.likedSongsDetails.set(track.videoId, { ...track, likedAt: now });
		return true;
	}
}

export async function getLikedSongIds(db: D1Database | undefined, userId: string): Promise<string[]> {
	if (db) {
		try {
			const { results } = await db
				.prepare('SELECT video_id as videoId FROM liked_songs WHERE user_id = ? ORDER BY liked_at DESC')
				.bind(userId)
				.all();
			return (results as any[])?.map((r) => r.videoId) || [];
		} catch (err) {
			console.warn('getLikedSongIds D1 error:', err);
			return [];
		}
	}

	const userLikes = memoryDb.likedSongs.get(userId);
	return userLikes ? Array.from(userLikes) : [];
}

export async function getLikedSongs(db: D1Database | undefined, userId: string): Promise<SongTrack[]> {
	if (db) {
		try {
			const { results } = await db
				.prepare(
					'SELECT video_id as videoId, title, artist, thumbnail, duration FROM liked_songs WHERE user_id = ? ORDER BY liked_at DESC'
				)
				.bind(userId)
				.all();
			return (results as any[]) || [];
		} catch (err) {
			console.warn('getLikedSongs D1 error:', err);
			return [];
		}
	}

	const ids = memoryDb.likedSongs.get(userId);
	if (!ids) return [];
	const tracks: SongTrack[] = [];
	for (const id of ids) {
		const track = memoryDb.likedSongsDetails.get(id);
		if (track) tracks.push(track);
	}
	return tracks;
}

// ─── History ────────────────────────────────────────────────────────────────

export async function recordHistory(
	db: D1Database | undefined,
	userId: string,
	rawTrack: SongTrack
): Promise<void> {
	const track = sanitizeTrack(rawTrack);
	const now = Math.floor(Date.now() / 1000);

	if (db) {
		try {
			await db
				.prepare(
					'INSERT INTO history (user_id, video_id, title, artist, thumbnail, duration, played_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
				)
				.bind(userId, track.videoId, track.title, track.artist, track.thumbnail, track.duration, now)
				.run();
		} catch (err) {
			console.warn('recordHistory D1 error:', err);
		}
	} else {
		memoryDb.history.unshift({ userId, track, playedAt: now });
		if (memoryDb.history.length > 50) memoryDb.history.pop();
	}
}

export async function getRecentHistory(
	db: D1Database | undefined,
	userId: string,
	limit: number = 30
): Promise<SongTrack[]> {
	const safeLimit = Math.max(1, Math.min(100, limit));
	if (db) {
		try {
			const { results } = await db
				.prepare(
					`SELECT video_id as videoId, title, artist, thumbnail, duration
					 FROM history
					 WHERE user_id = ?
					 ORDER BY played_at DESC
					 LIMIT ?`
				)
				.bind(userId, safeLimit)
				.all();

			const seen = new Set<string>();
			const unique: SongTrack[] = [];
			for (const r of (results as any[]) || []) {
				if (!seen.has(r.videoId)) {
					seen.add(r.videoId);
					unique.push(r);
				}
			}
			return unique;
		} catch (err) {
			console.warn('getRecentHistory D1 error:', err);
			return [];
		}
	}

	const seen = new Set<string>();
	const unique: SongTrack[] = [];
	for (const item of memoryDb.history) {
		if (item.userId === userId && !seen.has(item.track.videoId)) {
			seen.add(item.track.videoId);
			unique.push(item.track);
		}
	}
	return unique.slice(0, safeLimit);
}

// ─── Car Mode Library Pool ──────────────────────────────────────────────────

export interface CarRideLibrary {
	likedTracks: SongTrack[];
	playlists: (Playlist & { tracks: SongTrack[] })[];
}

export async function getCarRideLibrary(
	db: D1Database | undefined,
	userId: string
): Promise<CarRideLibrary> {
	const [likedTracks, playlists] = await Promise.all([
		getLikedSongs(db, userId),
		getUserPlaylists(db, userId)
	]);

	if (playlists.length === 0) {
		return { likedTracks, playlists: [] };
	}

	if (db) {
		try {
			const { results } = await db
				.prepare(
					`SELECT pt.playlist_id as playlistId, pt.video_id as videoId,
					        pt.title, pt.artist, pt.thumbnail, pt.duration, pt.position
					 FROM playlist_tracks pt
					 INNER JOIN playlists p ON p.id = pt.playlist_id
					 WHERE p.user_id = ?
					 ORDER BY pt.playlist_id ASC, pt.position ASC`
				)
				.bind(userId)
				.all();

			const tracksByPlaylist = new Map<string, SongTrack[]>();
			for (const row of (results as any[]) || []) {
				const list = tracksByPlaylist.get(row.playlistId) || [];
				list.push({
					videoId: row.videoId,
					title: row.title,
					artist: row.artist,
					thumbnail: row.thumbnail,
					duration: row.duration
				});
				tracksByPlaylist.set(row.playlistId, list);
			}

			return {
				likedTracks,
				playlists: playlists.map((pl) => ({
					...pl,
					tracks: tracksByPlaylist.get(pl.id) || [],
					tracksCount: (tracksByPlaylist.get(pl.id) || []).length
				}))
			};
		} catch (err) {
			console.warn('getCarRideLibrary D1 error:', err);
			return {
				likedTracks,
				playlists: playlists.map((pl) => ({ ...pl, tracks: [] }))
			};
		}
	}

	// Memory fallback
	return {
		likedTracks,
		playlists: playlists.map((pl) => {
			const memPl = memoryDb.playlists.get(pl.id);
			const tracks = ((memPl?.tracks as (SongTrack & { position: number })[] | undefined) || [])
				.slice()
				.sort((a, b) => a.position - b.position)
				.map(({ position: _pos, ...track }) => track);
			return {
				...pl,
				tracks,
				tracksCount: tracks.length
			};
		})
	};
}

// ─── Developer's Choice ("Gokul's Pick") ────────────────────────────────────

const DEV_CHOICE_KEY = 'dev_choice';

export async function getDevChoice(db: D1Database | undefined): Promise<DevChoice | null> {
	if (db) {
		try {
			const row = await db
				.prepare('SELECT value FROM system_settings WHERE key = ? LIMIT 1')
				.bind(DEV_CHOICE_KEY)
				.first<{ value: string | null }>();

			if (!row?.value) return null;
			const parsed = JSON.parse(row.value) as Partial<DevChoice>;
			if (!parsed?.track) return null;
			return {
				track: sanitizeTrack(parsed.track),
				note: parsed.note ? String(parsed.note).trim().slice(0, 160) : undefined,
				pickedBy: String(parsed.pickedBy || 'Gokul').slice(0, 60),
				updatedAt: Number(parsed.updatedAt) || 0
			};
		} catch (err) {
			console.warn('getDevChoice D1 error:', err);
			return null;
		}
	}

	return memoryDb.devChoice;
}

export async function setDevChoice(
	db: D1Database | undefined,
	rawTrack: SongTrack,
	note: string | undefined,
	pickedBy: string
): Promise<DevChoice> {
	const track = sanitizeTrack(rawTrack);
	const cleanNote = note ? String(note).trim().slice(0, 160) : undefined;
	const now = Math.floor(Date.now() / 1000);
	const choice: DevChoice = {
		track,
		note: cleanNote || undefined,
		pickedBy: String(pickedBy || 'Gokul').trim().slice(0, 60) || 'Gokul',
		updatedAt: now
	};

	if (db) {
		await db
			.prepare(
				`INSERT INTO system_settings (key, value, updated_at)
				 VALUES (?, ?, ?)
				 ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
			)
			.bind(DEV_CHOICE_KEY, JSON.stringify(choice), now)
			.run();
	} else {
		memoryDb.devChoice = choice;
	}

	return choice;
}

export async function clearDevChoice(db: D1Database | undefined): Promise<void> {
	if (db) {
		await db.prepare('DELETE FROM system_settings WHERE key = ?').bind(DEV_CHOICE_KEY).run();
	} else {
		memoryDb.devChoice = null;
	}
}
