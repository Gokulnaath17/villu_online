import type { Playlist, SongTrack } from '#lib/types';
import type { B2EnvConfig } from '#lib/server/cf';
import {
	B2_TRACK_PREFIX,
	PERSONAL_STORAGE_COVER,
	PERSONAL_STORAGE_PLAYLIST_ID,
	PERSONAL_STORAGE_PLAYLIST_NAME
} from '#lib/track-id';

const B2_AUTH_CACHE_KEY = 'b2:auth:v1';
const B2_TRACKS_CACHE_KEY = 'b2:tracks:v1';
const AUTH_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours (B2 tokens last up to 24h)
const TRACKS_TTL_MS = 5 * 60 * 1000; // 5 minutes

const AUDIO_EXTENSIONS: Record<string, string> = {
	mp3: 'audio/mpeg',
	m4a: 'audio/mp4',
	aac: 'audio/aac',
	flac: 'audio/flac',
	ogg: 'audio/ogg',
	oga: 'audio/ogg',
	opus: 'audio/opus',
	wav: 'audio/wav',
	wave: 'audio/wav',
	webm: 'audio/webm',
	aif: 'audio/aiff',
	aiff: 'audio/aiff'
};

interface B2AuthSession {
	apiUrl: string;
	downloadUrl: string;
	authorizationToken: string;
	accountId: string;
	bucketId: string;
	bucketName: string;
	fetchedAt: number;
}

export interface B2TrackRecord {
	id: string;
	fileName: string;
	contentType: string;
	contentLength: number;
	uploadedAt: number; // epoch seconds
	track: SongTrack;
}

interface B2TracksCache {
	bucketName: string;
	fetchedAt: number;
	items: B2TrackRecord[];
}

// In-memory isolate caches (used alongside KV for fast repeated access)
let memoryAuth: B2AuthSession | null = null;
let memoryTracks: B2TracksCache | null = null;

export function isB2Configured(env: B2EnvConfig): boolean {
	return Boolean(env.B2_KEY_ID && env.B2_APPLICATION_KEY);
}

function getFileExtension(fileName: string): string {
	const lastDot = fileName.lastIndexOf('.');
	if (lastDot === -1) return '';
	return fileName.slice(lastDot + 1).toLowerCase();
}

function isAudioFile(file: { fileName?: string; contentType?: string }): boolean {
	const name = file.fileName || '';
	if (!name || name.endsWith('/')) return false;
	const ct = (file.contentType || '').split(';')[0].trim().toLowerCase();
	if (ct.startsWith('audio/')) return true;
	const ext = getFileExtension(name);
	return ext in AUDIO_EXTENSIONS;
}

export function normalizeAudioContentType(
	upstreamContentType: string | null | undefined,
	fileName: string
): string {
	const raw = (upstreamContentType || '').split(';')[0].trim().toLowerCase();
	if (raw === 'audio/x-wav' || raw === 'audio/wave' || raw === 'audio/vnd.wave') {
		return 'audio/wav';
	}
	if (raw === 'audio/x-m4a') {
		return 'audio/mp4';
	}
	if (raw === 'audio/x-flac') {
		return 'audio/flac';
	}
	if (raw === 'audio/mp3') {
		return 'audio/mpeg';
	}
	if (raw && raw !== 'b2/x-auto' && raw !== 'application/octet-stream' && raw !== 'binary/octet-stream') {
		return raw;
	}
	const ext = getFileExtension(fileName);
	return AUDIO_EXTENSIONS[ext] || 'audio/mpeg';
}

function smartTitleCase(text: string): string {
	if (!text) return text;
	// Only auto-title-case strings that are entirely lowercase or entirely uppercase
	const isAllLower = text === text.toLowerCase();
	const isAllUpper = text === text.toUpperCase() && text !== text.toLowerCase();
	if (!isAllLower && !isAllUpper) return text;

	return text
		.toLowerCase()
		.split(' ')
		.map((word) => (word ? word[0].toUpperCase() + word.slice(1) : word))
		.join(' ');
}

function cleanSegment(raw: string): string {
	return raw
		.replace(/[_]+/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();
}

export function parseB2Filename(fileName: string): { title: string; artist: string; album?: string } {
	const normalized = fileName.replace(/^\/+/, '');
	const parts = normalized.split('/').filter(Boolean);
	const rawFile = parts.pop() || normalized;
	const folderParts = parts;

	const lastDot = rawFile.lastIndexOf('.');
	const baseWithoutExt = lastDot > 0 ? rawFile.slice(0, lastDot) : rawFile;
	const cleaned = cleanSegment(baseWithoutExt);

	const folderLabel =
		folderParts.length > 0 ? smartTitleCase(cleanSegment(folderParts[folderParts.length - 1])) : undefined;

	// Split "Artist - Title" when separated by a spaced dash
	const dashIdx = cleaned.indexOf(' - ');
	if (dashIdx > 0 && dashIdx + 3 < cleaned.length) {
		const artistPart = smartTitleCase(cleaned.slice(0, dashIdx).trim());
		const titlePart = smartTitleCase(cleaned.slice(dashIdx + 3).trim());
		if (artistPart && titlePart) {
			return {
				title: titlePart,
				artist: artistPart,
				album: folderLabel || PERSONAL_STORAGE_PLAYLIST_NAME
			};
		}
	}

	return {
		title: smartTitleCase(cleaned) || rawFile,
		artist: folderLabel || PERSONAL_STORAGE_PLAYLIST_NAME,
		album: folderLabel || PERSONAL_STORAGE_PLAYLIST_NAME
	};
}

export async function computeB2TrackId(fileName: string): Promise<string> {
	const data = new TextEncoder().encode(fileName);
	const digest = await crypto.subtle.digest('SHA-256', data);
	const bytes = new Uint8Array(digest);
	let hex = '';
	for (let i = 0; i < 12; i++) {
		hex += bytes[i].toString(16).padStart(2, '0');
	}
	return `${B2_TRACK_PREFIX}${hex}`;
}

function encodeB2Path(fileName: string): string {
	return fileName
		.split('/')
		.map((segment) => encodeURIComponent(segment))
		.join('/');
}

function isAuthValid(auth: B2AuthSession | null, env: B2EnvConfig): auth is B2AuthSession {
	if (!auth) return false;
	if (Date.now() - auth.fetchedAt >= AUTH_TTL_MS) return false;
	if (env.B2_BUCKET_NAME && auth.bucketName !== env.B2_BUCKET_NAME) return false;
	return Boolean(auth.apiUrl && auth.downloadUrl && auth.authorizationToken && auth.bucketId && auth.bucketName);
}

async function authorizeB2(
	env: B2EnvConfig,
	kv?: KVNamespace | null,
	forceRefresh = false
): Promise<B2AuthSession> {
	if (!isB2Configured(env)) {
		throw new Error('Backblaze B2 credentials are not configured');
	}

	if (!forceRefresh) {
		if (isAuthValid(memoryAuth, env)) {
			return memoryAuth;
		}
		if (kv) {
			try {
				const raw = await kv.get(B2_AUTH_CACHE_KEY);
				if (raw) {
					const parsed = JSON.parse(raw) as B2AuthSession;
					if (isAuthValid(parsed, env)) {
						memoryAuth = parsed;
						return parsed;
					}
				}
			} catch (err) {
				console.warn('B2 auth KV read error:', err);
			}
		}
	}

	const basicCreds = btoa(`${env.B2_KEY_ID}:${env.B2_APPLICATION_KEY}`);
	const authRes = await fetch('https://api.backblazeb2.com/b2api/v2/b2_authorize_account', {
		method: 'GET',
		headers: {
			Authorization: `Basic ${basicCreds}`
		}
	});

	if (!authRes.ok) {
		throw new Error(`Backblaze B2 auth failed (${authRes.status})`);
	}

	const authData = (await authRes.json()) as any;
	const apiUrl = String(authData.apiUrl || '');
	const downloadUrl = String(authData.downloadUrl || '');
	const authorizationToken = String(authData.authorizationToken || '');
	const accountId = String(authData.accountId || '');
	let bucketId = String(authData.allowed?.bucketId || env.B2_BUCKET_ID || '');
	let bucketName = String(authData.allowed?.bucketName || env.B2_BUCKET_NAME || '');

	if (!bucketId || !bucketName) {
		const listBucketsRes = await fetch(`${apiUrl}/b2api/v2/b2_list_buckets`, {
			method: 'POST',
			headers: {
				Authorization: authorizationToken,
				'Content-Type': 'application/json'
			},
			body: JSON.stringify({
				accountId,
				bucketName: bucketName || undefined
			})
		});

		if (!listBucketsRes.ok) {
			throw new Error(`Backblaze B2 bucket lookup failed (${listBucketsRes.status})`);
		}

		const bucketData = (await listBucketsRes.json()) as any;
		const match = (bucketData.buckets || []).find(
			(b: any) =>
				(bucketName && b.bucketName === bucketName) || (bucketId && b.bucketId === bucketId)
		) || bucketData.buckets?.[0];

		if (!match) {
			throw new Error('Backblaze B2 bucket not found for configured key');
		}
		bucketId = String(match.bucketId);
		bucketName = String(match.bucketName);
	}

	const session: B2AuthSession = {
		apiUrl,
		downloadUrl,
		authorizationToken,
		accountId,
		bucketId,
		bucketName,
		fetchedAt: Date.now()
	};

	memoryAuth = session;
	if (kv) {
		try {
			await kv.put(B2_AUTH_CACHE_KEY, JSON.stringify(session), {
				expirationTtl: Math.floor(AUTH_TTL_MS / 1000)
			});
		} catch (err) {
			console.warn('B2 auth KV write error:', err);
		}
	}

	return session;
}

function isTracksCacheValid(cache: B2TracksCache | null, env: B2EnvConfig): cache is B2TracksCache {
	if (!cache) return false;
	if (Date.now() - cache.fetchedAt >= TRACKS_TTL_MS) return false;
	if (env.B2_BUCKET_NAME && cache.bucketName !== env.B2_BUCKET_NAME) return false;
	return Array.isArray(cache.items);
}

export async function listB2Tracks(
	env: B2EnvConfig,
	kv?: KVNamespace | null,
	options: { forceRefresh?: boolean } = {}
): Promise<B2TrackRecord[]> {
	if (!isB2Configured(env)) {
		return [];
	}

	const forceRefresh = options.forceRefresh === true;

	if (!forceRefresh) {
		if (isTracksCacheValid(memoryTracks, env)) {
			return memoryTracks.items;
		}
		if (kv) {
			try {
				const raw = await kv.get(B2_TRACKS_CACHE_KEY);
				if (raw) {
					const parsed = JSON.parse(raw) as B2TracksCache;
					if (isTracksCacheValid(parsed, env)) {
						memoryTracks = parsed;
						return parsed.items;
					}
				}
			} catch (err) {
				console.warn('B2 tracks KV read error:', err);
			}
		}
	}

	let auth = await authorizeB2(env, kv, false);
	const rawFiles: any[] = [];
	let startFileName: string | undefined = undefined;
	let retriedAuth = false;

	for (let page = 0; page < 10; page++) {
		const res = await fetch(`${auth.apiUrl}/b2api/v2/b2_list_file_names`, {
			method: 'POST',
			headers: {
				Authorization: auth.authorizationToken,
				'Content-Type': 'application/json'
			},
			body: JSON.stringify({
				bucketId: auth.bucketId,
				maxFileCount: 1000,
				startFileName
			})
		});

		if (res.status === 401 && !retriedAuth) {
			retriedAuth = true;
			auth = await authorizeB2(env, kv, true);
			page -= 1;
			continue;
		}

		if (!res.ok) {
			throw new Error(`Backblaze B2 list files failed (${res.status})`);
		}

		const data = (await res.json()) as any;
		const files = Array.isArray(data.files) ? data.files : [];
		rawFiles.push(...files);

		if (data.nextFileName) {
			startFileName = String(data.nextFileName);
		} else {
			break;
		}
	}

	const audioFiles = rawFiles.filter(isAudioFile);
	const items: B2TrackRecord[] = await Promise.all(
		audioFiles.map(async (file) => {
			const fileName = String(file.fileName);
			const id = await computeB2TrackId(fileName);
			const { title, artist, album } = parseB2Filename(fileName);
			const contentType = normalizeAudioContentType(file.contentType, fileName);
			const uploadedAt = Math.floor((Number(file.uploadTimestamp) || Date.now()) / 1000);

			return {
				id,
				fileName,
				contentType,
				contentLength: Number(file.contentLength) || 0,
				uploadedAt,
				track: {
					videoId: id,
					title,
					artist,
					thumbnail: PERSONAL_STORAGE_COVER,
					duration: 0,
					album,
					source: 'b2'
				}
			};
		})
	);

	// Newest uploads first
	items.sort((a, b) => b.uploadedAt - a.uploadedAt);

	const cachePayload: B2TracksCache = {
		bucketName: auth.bucketName,
		fetchedAt: Date.now(),
		items
	};

	memoryTracks = cachePayload;
	if (kv) {
		try {
			await kv.put(B2_TRACKS_CACHE_KEY, JSON.stringify(cachePayload), {
				expirationTtl: Math.floor(TRACKS_TTL_MS / 1000)
			});
		} catch (err) {
			console.warn('B2 tracks KV write error:', err);
		}
	}

	return items;
}

export async function getB2Playlist(
	env: B2EnvConfig,
	kv?: KVNamespace | null,
	forceRefresh = false
): Promise<Playlist> {
	const items = await listB2Tracks(env, kv, { forceRefresh });
	const latestUpdatedAt = items.length > 0 ? Math.max(...items.map((i) => i.uploadedAt)) : Math.floor(Date.now() / 1000);

	return {
		id: PERSONAL_STORAGE_PLAYLIST_ID,
		userId: 'system',
		name: PERSONAL_STORAGE_PLAYLIST_NAME,
		description: 'Audio files streamed directly from your private Backblaze B2 bucket',
		coverUrl: PERSONAL_STORAGE_COVER,
		isPublic: true,
		isReadOnly: true,
		source: 'b2',
		createdAt: latestUpdatedAt,
		updatedAt: latestUpdatedAt,
		tracksCount: items.length,
		tracks: items.map((i) => i.track)
	};
}

export async function findB2TrackById(
	env: B2EnvConfig,
	kv: KVNamespace | null | undefined,
	trackId: string
): Promise<B2TrackRecord | null> {
	const cached = await listB2Tracks(env, kv, { forceRefresh: false });
	const hit = cached.find((item) => item.id === trackId);
	if (hit) return hit;

	// Retry fresh once in case the file was uploaded very recently
	const fresh = await listB2Tracks(env, kv, { forceRefresh: true });
	return fresh.find((item) => item.id === trackId) || null;
}

export async function fetchB2AudioStream(
	env: B2EnvConfig,
	kv: KVNamespace | null | undefined,
	trackId: string,
	rangeHeader: string | null
): Promise<{ response: Response; contentType: string }> {
	const record = await findB2TrackById(env, kv, trackId);
	if (!record) {
		throw new Error('Storage track not found');
	}

	let auth = await authorizeB2(env, kv, false);
	const headers: Record<string, string> = {
		Authorization: auth.authorizationToken,
		Accept: '*/*'
	};
	if (rangeHeader) {
		headers['Range'] = rangeHeader;
	}

	const url = `${auth.downloadUrl}/file/${encodeURIComponent(auth.bucketName)}/${encodeB2Path(record.fileName)}`;
	let upstreamRes = await fetch(url, { headers, redirect: 'follow' });

	if (upstreamRes.status === 401) {
		auth = await authorizeB2(env, kv, true);
		headers['Authorization'] = auth.authorizationToken;
		const retryUrl = `${auth.downloadUrl}/file/${encodeURIComponent(auth.bucketName)}/${encodeB2Path(record.fileName)}`;
		upstreamRes = await fetch(retryUrl, { headers, redirect: 'follow' });
	}

	if (!upstreamRes.ok) {
		throw new Error(`Backblaze B2 download failed (${upstreamRes.status})`);
	}

	const contentType = normalizeAudioContentType(
		upstreamRes.headers.get('content-type'),
		record.fileName
	);

	return { response: upstreamRes, contentType };
}
