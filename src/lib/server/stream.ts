import type { StreamData } from '#lib/types';

export type AudioFormatPreference = 'm4a' | 'webm' | 'opus';

export const DEFAULT_STREAM_USER_AGENT =
	'com.google.android.youtube/20.10.38 (Linux; U; Android 11) gzip';

// Ensure fetch is bound to globalThis in Workers isolate
if (typeof globalThis.fetch === 'function') {
	try {
		globalThis.fetch = globalThis.fetch.bind(globalThis);
	} catch {}
}

// In-memory fallback cache for development or when KV is not bound
const memoryStreamCache = new Map<string, StreamData>();

interface InnertubeClientConfig {
	name: string;
	userAgent: string;
	client: Record<string, unknown>;
}

// Ordered list of Innertube clients that return direct playable audio URLs
// without requiring signature deciphering.
// Note: ANDROID 21.02.35 no longer exposes direct URLs for pure audio formats.
const INNERTUBE_CLIENTS: InnertubeClientConfig[] = [
	{
		name: 'ANDROID',
		userAgent: DEFAULT_STREAM_USER_AGENT,
		client: {
			clientName: 'ANDROID',
			clientVersion: '20.10.38',
			androidSdkVersion: 30,
			userAgent: DEFAULT_STREAM_USER_AGENT,
			hl: 'en',
			timeZone: 'UTC',
			utcOffsetMinutes: 0,
			osName: 'Android',
			osVersion: '11'
		}
	},
	{
		name: 'ANDROID_VR',
		userAgent:
			'com.google.android.apps.youtube.vr.oculus/1.60.19 (Linux; U; Android 12L; eureka-user Build/SQ3A.220605.009.A1) gzip',
		client: {
			clientName: 'ANDROID_VR',
			clientVersion: '1.60.19',
			deviceMake: 'Oculus',
			deviceModel: 'Quest 3',
			androidSdkVersion: 32,
			hl: 'en',
			timeZone: 'UTC',
			utcOffsetMinutes: 0,
			osName: 'Android',
			osVersion: '12L'
		}
	},
	{
		name: 'IOS',
		userAgent: 'com.google.ios.youtube/20.10.4 (iPhone16,2; U; CPU iOS 18_3_2 like Mac OS X;)',
		client: {
			clientName: 'IOS',
			clientVersion: '20.10.4',
			deviceMake: 'Apple',
			deviceModel: 'iPhone16,2',
			osName: 'iPhone',
			osVersion: '18.3.2.22D82',
			hl: 'en',
			timeZone: 'UTC',
			utcOffsetMinutes: 0
		}
	}
];

export function isStreamExpired(url: string | null | undefined): boolean {
	if (!url) return true;
	try {
		const match = url.match(/[?&]expire=(\d+)/);
		if (match && match[1]) {
			const expireEpochSec = parseInt(match[1], 10);
			const expireMs = expireEpochSec * 1000;
			// 30 minute grace window as per MECHANISM.md §3.1
			const gracePeriod = Date.now() + 30 * 60 * 1000;
			return gracePeriod >= expireMs;
		}
	} catch {
		// If parsing fails, consider safe to re-resolve
		return false;
	}
	return false;
}

function extractExpiry(url: string): number | undefined {
	const match = url.match(/[?&]expire=(\d+)/);
	if (match && match[1]) {
		return parseInt(match[1], 10) * 1000;
	}
	return undefined;
}

function pickPreferredFormat(
	formats: any[],
	preferredFormat?: AudioFormatPreference
): { format: any; isPureAudio: boolean } | null {
	const audioFormats = formats
		.filter((f) => f.mimeType && f.mimeType.startsWith('audio/') && f.url)
		.sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0));

	if (audioFormats.length > 0) {
		let chosen: any = null;
		if (preferredFormat === 'webm' || preferredFormat === 'opus') {
			chosen =
				audioFormats.find((f) => f.itag === 251) ||
				audioFormats.find((f) => f.mimeType.startsWith('audio/webm')) ||
				audioFormats.find((f) => f.mimeType.includes('opus')) ||
				audioFormats.find((f) => f.itag === 140) ||
				audioFormats[0];
		} else {
			chosen =
				audioFormats.find((f) => f.itag === 140) ||
				audioFormats.find((f) => f.mimeType.startsWith('audio/mp4')) ||
				audioFormats.find((f) => f.itag === 251) ||
				audioFormats[0];
		}
		if (chosen?.url) {
			return { format: chosen, isPureAudio: true };
		}
	}

	const progressive =
		formats.find((f) => f.itag === 18 && f.url) ||
		formats.find((f) => f.itag === 22 && f.url) ||
		formats.find((f) => f.url);

	if (progressive?.url) {
		return { format: progressive, isPureAudio: false };
	}

	return null;
}

function buildStreamData(
	videoId: string,
	format: any,
	userAgent: string
): StreamData {
	const rawMime = typeof format.mimeType === 'string' ? format.mimeType : '';
	const baseMime = rawMime.split(';')[0]?.trim() || 'audio/mp4';
	const codec = rawMime.includes('opus')
		? 'opus'
		: rawMime.includes('mp4a')
			? 'aac'
			: 'audio';

	return {
		videoId,
		url: format.url,
		itag: format.itag,
		codec,
		mimeType: baseMime,
		bitrate: format.bitrate,
		userAgent,
		expiresAt: extractExpiry(format.url)
	};
}

/**
 * Direct YouTube Innertube Player API with client fallbacks
 */
async function resolveViaInnertubeDirect(
	videoId: string,
	cookie?: string,
	preferredFormat?: AudioFormatPreference
): Promise<StreamData | null> {
	let progressiveFallback: StreamData | null = null;

	for (const cfg of INNERTUBE_CLIENTS) {
		try {
			const headers: Record<string, string> = {
				'Content-Type': 'application/json',
				'User-Agent': cfg.userAgent
			};
			if (cookie) {
				headers['Cookie'] = cookie;
			}

			const res = await fetch('https://www.youtube.com/youtubei/v1/player?prettyPrint=false', {
				method: 'POST',
				headers,
				body: JSON.stringify({
					context: { client: cfg.client },
					videoId
				})
			});

			if (!res.ok) continue;
			const data = (await res.json()) as any;

			if (data.playabilityStatus?.status !== 'OK') {
				console.warn(
					`Innertube ${cfg.name} playability status: ${data.playabilityStatus?.status}`
				);
				continue;
			}

			const formats: any[] = [
				...(data.streamingData?.formats || []),
				...(data.streamingData?.adaptiveFormats || [])
			];

			const picked = pickPreferredFormat(formats, preferredFormat);
			if (!picked) continue;

			const streamData = buildStreamData(videoId, picked.format, cfg.userAgent);
			if (picked.isPureAudio) {
				return streamData;
			}
			if (!progressiveFallback) {
				progressiveFallback = streamData;
			}
		} catch (err) {
			console.warn(`Innertube ${cfg.name} resolution failed:`, err);
		}
	}

	return progressiveFallback;
}

/**
 * Main stream resolver with KV caching & client/format fallback logic
 */
export async function resolveStream(
	videoId: string,
	kv?: KVNamespace | null,
	forceRefresh: boolean = false,
	cookie?: string,
	preferredFormat?: AudioFormatPreference
): Promise<StreamData> {
	// Normalize opus -> webm since YouTube serves Opus inside WebM containers (itag 251/250/249)
	const normalizedFormat =
		preferredFormat === 'opus' ? 'webm' : preferredFormat;
	const cacheKey = normalizedFormat
		? `stream:${videoId}:${normalizedFormat}`
		: `stream:${videoId}`;

	// 1. Check KV or Memory cache if not forcing refresh
	if (!forceRefresh) {
		if (kv) {
			try {
				const cachedStr = await kv.get(cacheKey);
				if (cachedStr) {
					const cached = JSON.parse(cachedStr) as StreamData;
					if (!isStreamExpired(cached.url)) {
						// Ignore legacy cached non-audio progressive streams when a pure audio format was requested
						const isLegacyMismatch =
							normalizedFormat && (!cached.mimeType || !cached.mimeType.startsWith('audio/'));
						if (!isLegacyMismatch) {
							return { ...cached, fromCache: true };
						}
					}
				}
			} catch (err) {
				console.warn('KV cache read error:', err);
			}
		} else {
			const mem = memoryStreamCache.get(cacheKey);
			if (mem && !isStreamExpired(mem.url)) {
				const isLegacyMismatch =
					normalizedFormat && (!mem.mimeType || !mem.mimeType.startsWith('audio/'));
				if (!isLegacyMismatch) {
					return { ...mem, fromCache: true };
				}
			}
		}
	}

	// 2. Try Direct Innertube Player API with client fallbacks
	const stream = await resolveViaInnertubeDirect(videoId, cookie, normalizedFormat);

	if (!stream || !stream.url) {
		throw new Error(`Failed to resolve playable audio stream for videoId: ${videoId}`);
	}

	// 3. Save to cache
	if (kv) {
		try {
			// TTL: remaining seconds minus 30 mins
			const ttlSec = stream.expiresAt
				? Math.max(60, Math.floor((stream.expiresAt - Date.now() - 30 * 60 * 1000) / 1000))
				: 14400; // 4 hours default
			await kv.put(cacheKey, JSON.stringify(stream), { expirationTtl: ttlSec });
		} catch (err) {
			console.warn('KV cache write error:', err);
		}
	} else {
		memoryStreamCache.set(cacheKey, stream);
	}

	return stream;
}
