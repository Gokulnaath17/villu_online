import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getCarRideLibrary } from '#lib/server/db';
import { getB2Playlist, isB2Configured } from '#lib/server/b2';
import { getBindings } from '#lib/server/cf';

export const GET: RequestHandler = async ({ locals, platform }) => {
	if (!locals.user) throw error(401, 'Unauthorized');

	const bindings = getBindings(platform);
	const { DB, STREAM_CACHE } = bindings;

	const [data, storagePlaylist] = await Promise.all([
		getCarRideLibrary(DB, locals.user.id),
		isB2Configured(bindings)
			? getB2Playlist(bindings, STREAM_CACHE).catch((err) => {
					console.warn('Car Mode B2 playlist load failed:', err);
					return null;
				})
			: Promise.resolve(null)
	]);

	if (storagePlaylist && storagePlaylist.tracks && storagePlaylist.tracks.length > 0) {
		data.playlists.unshift({
			...storagePlaylist,
			tracks: storagePlaylist.tracks
		});
	}

	return json(data, {
		headers: {
			'Cache-Control': 'private, no-store'
		}
	});
};
