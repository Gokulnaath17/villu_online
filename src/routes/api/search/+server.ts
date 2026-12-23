import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { searchTracksWithDiagnostics } from '#lib/server/search';
import { getBindings } from '#lib/server/cf';
import { getSystemSetting } from '#lib/server/admin';

export const GET: RequestHandler = async ({ url, platform, locals }) => {
	if (!locals.user) throw error(401, 'Unauthorized');

	const q = url.searchParams.get('q');
	if (!q || !q.trim()) {
		return json([]);
	}

	const cleanQuery = q.trim().slice(0, 100);
	const wantsDebug = url.searchParams.get('debug') === '1' && locals.user.role === 'admin';

	try {
		const { DB, STREAM_CACHE, YOUTUBE_COOKIE } = getBindings(platform);
		const dbCookie = await getSystemSetting(DB, 'youtube_cookie');
		const effectiveCookie = YOUTUBE_COOKIE || dbCookie || undefined;

		const { tracks, diagnostics, allTiersErrored, fromCache } = await searchTracksWithDiagnostics(
			cleanQuery,
			STREAM_CACHE,
			{ cookie: effectiveCookie, skipCache: wantsDebug }
		);

		if (wantsDebug) {
			return json(
				{
					query: cleanQuery,
					count: tracks.length,
					fromCache,
					hasCookie: !!effectiveCookie,
					allTiersErrored,
					diagnostics,
					sample: tracks[0] ?? null
				},
				{ headers: { 'Cache-Control': 'no-store' } }
			);
		}

		if (tracks.length === 0 && allTiersErrored) {
			console.error('All search tiers failed:', JSON.stringify(diagnostics));
			throw error(502, 'Search upstream unavailable from edge right now. Please try again.');
		}

		return json(tracks, {
			headers: {
				'Cache-Control': tracks.length > 0 ? 'private, max-age=1800' : 'no-store'
			}
		});
	} catch (err: any) {
		if (err?.status) throw err;
		console.error('Search error:', err);
		throw error(500, err?.message || 'Search failed');
	}
};
