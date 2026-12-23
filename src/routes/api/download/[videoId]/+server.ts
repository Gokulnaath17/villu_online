import { error, isHttpError } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import {
	resolveStream,
	DEFAULT_STREAM_USER_AGENT,
	type AudioFormatPreference
} from '#lib/server/stream';
import { getBindings } from '#lib/server/cf';
import { isValidVideoId } from '#lib/server/db';
import { getSystemSetting } from '#lib/server/admin';

function resolveFormatPreference(raw: string): AudioFormatPreference {
	if (raw === 'webm') return 'webm';
	if (raw === 'opus') return 'opus';
	return 'm4a';
}

function getExtensionAndMime(
	upstreamContentType: string | null,
	fallbackMime: string | undefined,
	preferred: AudioFormatPreference
): { mime: string; ext: string } {
	const baseMime = (upstreamContentType || fallbackMime || '').split(';')[0]?.trim().toLowerCase();

	if (baseMime === 'audio/webm' || baseMime === 'video/webm') {
		return { mime: 'audio/webm', ext: 'webm' };
	}
	if (baseMime === 'audio/ogg') {
		return { mime: 'audio/ogg', ext: 'opus' };
	}
	if (baseMime === 'audio/mp4' || baseMime === 'audio/m4a') {
		return { mime: 'audio/mp4', ext: 'm4a' };
	}
	if (baseMime === 'video/mp4') {
		return { mime: 'video/mp4', ext: 'mp4' };
	}

	if (preferred === 'webm' || preferred === 'opus') {
		return { mime: 'audio/webm', ext: 'webm' };
	}
	return { mime: 'audio/mp4', ext: 'm4a' };
}

function buildContentDisposition(rawTitle: string, ext: string): string {
	const cleaned = rawTitle
		.replace(/[/\\?%*:|"<>]/g, '_')
		.replace(/[\r\n]+/g, ' ')
		.trim()
		.slice(0, 160);
	const utf8Filename = `${cleaned || 'audio'}.${ext}`;
	const asciiBase =
		cleaned
			.replace(/[^\x20-\x7E]/g, '_')
			.replace(/["\\]/g, '_')
			.replace(/[_ ]+/g, ' ')
			.trim() || 'audio';
	const encodedUtf8 = encodeURIComponent(utf8Filename).replace(
		/['()*]/g,
		(c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`
	);
	return `attachment; filename="${asciiBase}.${ext}"; filename*=UTF-8''${encodedUtf8}`;
}

export const GET: RequestHandler = async ({ params, url, platform, locals }) => {
	if (!locals.user) throw error(401, 'Unauthorized');

	const { videoId } = params;
	if (!isValidVideoId(videoId)) {
		throw error(400, 'Invalid videoId format');
	}

	const requestedFormat = (url.searchParams.get('format') || 'm4a').toLowerCase();
	const preferredFormat = resolveFormatPreference(requestedFormat);

	const title = (url.searchParams.get('title') || videoId).slice(0, 200);
	const artist = (url.searchParams.get('artist') || 'Unknown Artist').slice(0, 200);

	const { DB, STREAM_CACHE, YOUTUBE_COOKIE } = getBindings(platform);
	const dbCookie = await getSystemSetting(DB, 'youtube_cookie');
	const effectiveCookie = YOUTUBE_COOKIE || dbCookie || undefined;

	try {
		let stream = await resolveStream(
			videoId,
			STREAM_CACHE,
			false,
			effectiveCookie,
			preferredFormat
		);

		let upstreamRes = await fetch(stream.url, {
			headers: {
				'User-Agent': stream.userAgent || DEFAULT_STREAM_USER_AGENT,
				Accept: '*/*'
			},
			redirect: 'follow'
		});

		if (!upstreamRes.ok) {
			stream = await resolveStream(
				videoId,
				STREAM_CACHE,
				true,
				effectiveCookie,
				preferredFormat
			);
			upstreamRes = await fetch(stream.url, {
				headers: {
					'User-Agent': stream.userAgent || DEFAULT_STREAM_USER_AGENT,
					Accept: '*/*'
				},
				redirect: 'follow'
			});
			if (!upstreamRes.ok) {
				throw error(upstreamRes.status, 'Upstream stream unavailable');
			}
		}

		const { mime, ext } = getExtensionAndMime(
			upstreamRes.headers.get('content-type'),
			stream.mimeType,
			preferredFormat
		);

		const headers = new Headers();
		headers.set('Content-Type', mime);
		headers.set('Content-Disposition', buildContentDisposition(`${artist} - ${title}`, ext));
		headers.set('X-Download-Ext', ext);

		const contentLength = upstreamRes.headers.get('content-length');
		if (contentLength) {
			headers.set('Content-Length', contentLength);
		}

		headers.set(
			'Access-Control-Expose-Headers',
			'Content-Length, Content-Disposition, X-Download-Ext'
		);
		headers.set('Cache-Control', 'private, no-store');

		return new Response(upstreamRes.body, {
			status: 200,
			headers
		});
	} catch (err: any) {
		if (isHttpError(err)) throw err;
		console.error('Download proxy error:', err);
		throw error(500, err?.message || 'Failed to download audio');
	}
};
