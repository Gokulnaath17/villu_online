import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getBindings } from '#lib/server/cf';
import { getDevChoice, setDevChoice, clearDevChoice } from '#lib/server/db';
import { createAuditLog } from '#lib/server/admin';

export const GET: RequestHandler = async ({ platform, locals }) => {
	if (!locals.user) throw error(401, 'Unauthorized');

	const { DB } = getBindings(platform);
	const choice = await getDevChoice(DB);

	return json(choice, {
		headers: {
			'Cache-Control': 'no-store'
		}
	});
};

export const POST: RequestHandler = async ({ request, platform, locals }) => {
	if (!locals.user) throw error(401, 'Unauthorized');
	if (locals.user.role !== 'admin') throw error(403, 'Forbidden: Admin access required');

	const { DB } = getBindings(platform);

	let body: any;
	try {
		body = await request.json();
	} catch {
		throw error(400, 'Invalid JSON body');
	}

	if (!body?.track) {
		throw error(400, 'Missing track payload');
	}

	try {
		const pickedBy = locals.user.name || locals.user.username || 'Gokul';
		const choice = await setDevChoice(DB, body.track, body.note, pickedBy);

		await createAuditLog(DB, {
			userId: locals.user.id,
			username: locals.user.username,
			action: 'SET_DEV_CHOICE',
			details: `Set Developer's Choice to "${choice.track.title}" by ${choice.track.artist}`
		});

		return json(choice, {
			headers: {
				'Cache-Control': 'no-store'
			}
		});
	} catch (err: any) {
		throw error(400, err?.message || 'Failed to save Developer\'s Choice');
	}
};

export const DELETE: RequestHandler = async ({ platform, locals }) => {
	if (!locals.user) throw error(401, 'Unauthorized');
	if (locals.user.role !== 'admin') throw error(403, 'Forbidden: Admin access required');

	const { DB } = getBindings(platform);
	await clearDevChoice(DB);

	await createAuditLog(DB, {
		userId: locals.user.id,
		username: locals.user.username,
		action: 'CLEAR_DEV_CHOICE',
		details: "Cleared Developer's Choice spotlight"
	});

	return json(
		{ ok: true },
		{
			headers: {
				'Cache-Control': 'no-store'
			}
		}
	);
};
