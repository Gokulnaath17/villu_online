import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getCarRideLibrary } from '#lib/server/db';
import { getBindings } from '#lib/server/cf';

export const GET: RequestHandler = async ({ locals, platform }) => {
	if (!locals.user) throw error(401, 'Unauthorized');

	const { DB } = getBindings(platform);
	const data = await getCarRideLibrary(DB, locals.user.id);
	return json(data, {
		headers: {
			'Cache-Control': 'private, no-store'
		}
	});
};
