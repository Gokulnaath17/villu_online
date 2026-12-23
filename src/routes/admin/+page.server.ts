import { error, redirect, fail, type Actions, type ServerLoad } from '@sveltejs/kit';
import { getBindings } from '#lib/server/cf';
import {
	listAllUsers,
	toggleUserAccess,
	updateUserRole,
	deleteUserAccount,
	createManagedUser,
	listAuditLogs,
	listActiveSessions,
	revokeSessionById,
	listSystemListeningLogs,
	getSystemSetting,
	setSystemSetting
} from '#lib/server/admin';
import { resolveStream } from '#lib/server/stream';
import { isValidVideoId } from '#lib/server/db';

export const load: ServerLoad = async ({ locals, platform }) => {
	if (!locals.user) {
		throw redirect(303, '/login?redirectTo=/admin');
	}

	if (locals.user.role !== 'admin') {
		throw error(403, 'Forbidden: Admin access required');
	}

	const { DB, STREAM_CACHE, YOUTUBE_COOKIE } = getBindings(platform);
	const [users, auditLogs, activeSessions, listeningLogs, dbCookie, devChoiceRaw] = await Promise.all([
		listAllUsers(DB),
		listAuditLogs(DB, 50),
		listActiveSessions(DB, locals.session?.id),
		listSystemListeningLogs(DB, 30),
		getSystemSetting(DB, 'youtube_cookie'),
		getSystemSetting(DB, 'dev_choice')
	]);

	// Lightweight health diagnostics (no secrets exposed)
	const dbCounts: Record<string, number> = {};
	if (DB) {
		for (const table of ['users', 'sessions', 'playlists', 'liked_songs', 'history', 'audit_logs', 'system_settings']) {
			try {
				const row = await DB.prepare(`SELECT COUNT(*) as c FROM ${table}`).first<{ c: number }>();
				dbCounts[table] = row?.c ?? 0;
			} catch {
				dbCounts[table] = -1;
			}
		}
	}

	const kvCounts = { search: 0, radio: 0, stream: 0, other: 0, total: 0 };
	let kvOk = false;
	if (STREAM_CACHE) {
		try {
			const list = await STREAM_CACHE.list({ limit: 100 });
			kvOk = true;
			kvCounts.total = list.keys.length;
			for (const k of list.keys) {
				if (k.name.startsWith('search:')) kvCounts.search++;
				else if (k.name.startsWith('radio:')) kvCounts.radio++;
				else if (k.name.startsWith('stream:')) kvCounts.stream++;
				else kvCounts.other++;
			}
		} catch {
			kvOk = false;
		}
	}

	const effectiveCookie = dbCookie || YOUTUBE_COOKIE || '';
	const cookieSource: 'env' | 'd1' | 'none' = YOUTUBE_COOKIE ? 'env' : dbCookie ? 'd1' : 'none';

	return {
		users,
		auditLogs,
		activeSessions,
		listeningLogs,
		currentUserId: locals.user.id,
		hasCustomCookie: !!effectiveCookie,
		cookiePreview: effectiveCookie ? `${effectiveCookie.slice(0, 15)}...${effectiveCookie.slice(-10)}` : null,
		diagnosticsHealth: {
			dbBound: !!DB,
			kvBound: !!STREAM_CACHE,
			kvOk,
			dbCounts,
			kvCounts,
			cookieSource,
			hasDevChoice: !!devChoiceRaw,
			checkedAt: new Date().toISOString()
		}
	};
};

export const actions: Actions = {
	createUser: async ({ request, locals, platform }) => {
		if (!locals.user || locals.user.role !== 'admin') {
			throw error(403, 'Unauthorized');
		}

		const data = await request.formData();
		const username = (data.get('username') as string)?.trim();
		const password = data.get('password') as string;
		const name = (data.get('name') as string)?.trim();
		const email = (data.get('email') as string)?.trim();
		const role = (data.get('role') as string) || 'user';
		const isActive = data.get('isActive') === '1';

		if (!username || !password) {
			return fail(400, { error: 'Username and password are required', username, name, email });
		}

		if (password.length < 8) {
			return fail(400, { error: 'Password must be at least 8 characters long', username, name, email });
		}

		const { DB } = getBindings(platform);
		try {
			await createManagedUser(
				DB,
				{
					username,
					password,
					name,
					email,
					role,
					isActive
				},
				locals.user
			);
			return { success: true, message: `User "${username}" created successfully.` };
		} catch (err: any) {
			return fail(400, { error: err.message || 'Failed to create user', username, name, email });
		}
	},

	toggleAccess: async ({ request, locals, platform }) => {
		if (!locals.user || locals.user.role !== 'admin') {
			throw error(403, 'Unauthorized');
		}

		const data = await request.formData();
		const targetUserId = data.get('userId') as string;
		const isActive = data.get('isActive') === '1';

		if (!targetUserId) {
			return fail(400, { error: 'User ID is required' });
		}

		const { DB } = getBindings(platform);
		try {
			await toggleUserAccess(DB, targetUserId, isActive, locals.user);
			return { success: true, message: `User access ${isActive ? 'enabled' : 'disabled'}.` };
		} catch (err: any) {
			return fail(400, { error: err.message || 'Failed to update access' });
		}
	},

	changeRole: async ({ request, locals, platform }) => {
		if (!locals.user || locals.user.role !== 'admin') {
			throw error(403, 'Unauthorized');
		}

		const data = await request.formData();
		const targetUserId = data.get('userId') as string;
		const newRole = data.get('role') as 'admin' | 'user';

		if (!targetUserId || !newRole) {
			return fail(400, { error: 'User ID and role are required' });
		}

		const { DB } = getBindings(platform);
		try {
			await updateUserRole(DB, targetUserId, newRole, locals.user);
			return { success: true, message: `User role changed to ${newRole}.` };
		} catch (err: any) {
			return fail(400, { error: err.message || 'Failed to update role' });
		}
	},

	deleteUser: async ({ request, locals, platform }) => {
		if (!locals.user || locals.user.role !== 'admin') {
			throw error(403, 'Unauthorized');
		}

		const data = await request.formData();
		const targetUserId = data.get('userId') as string;

		if (!targetUserId) {
			return fail(400, { error: 'User ID is required' });
		}

		const { DB } = getBindings(platform);
		try {
			await deleteUserAccount(DB, targetUserId, locals.user);
			return { success: true, message: 'User account and associated data deleted.' };
		} catch (err: any) {
			return fail(400, { error: err.message || 'Failed to delete user' });
		}
	},

	revokeSession: async ({ request, locals, platform }) => {
		if (!locals.user || locals.user.role !== 'admin') {
			throw error(403, 'Unauthorized');
		}

		const data = await request.formData();
		const sessionId = data.get('sessionId') as string;

		if (!sessionId) {
			return fail(400, { error: 'Session ID is required' });
		}

		const { DB } = getBindings(platform);
		try {
			await revokeSessionById(DB, sessionId, locals.user);
			return { success: true, message: 'Session revoked.' };
		} catch (err: any) {
			return fail(400, { error: err.message || 'Failed to revoke session' });
		}
	},

	updateStreamCookie: async ({ request, locals, platform }) => {
		if (!locals.user || locals.user.role !== 'admin') {
			throw error(403, 'Unauthorized');
		}

		const data = await request.formData();
		const cookie = (data.get('cookie') as string)?.trim();

		if (!cookie) {
			return fail(400, { error: 'Cookie content is required' });
		}

		const { DB } = getBindings(platform);
		try {
			await setSystemSetting(DB, 'youtube_cookie', cookie, locals.user);
			return { success: true, message: 'YouTube streaming cookie saved. Pure audio stream extraction is active!' };
		} catch (err: any) {
			return fail(400, { error: err.message || 'Failed to save streaming cookie' });
		}
	},

	clearStreamCookie: async ({ locals, platform }) => {
		if (!locals.user || locals.user.role !== 'admin') {
			throw error(403, 'Unauthorized');
		}

		const { DB } = getBindings(platform);
		try {
			await setSystemSetting(DB, 'youtube_cookie', '', locals.user);
			return { success: true, message: 'Streaming cookie cleared.' };
		} catch (err: any) {
			return fail(400, { error: err.message || 'Failed to clear cookie' });
		}
	},

	checkStream: async ({ request, locals, platform }) => {
		if (!locals.user || locals.user.role !== 'admin') {
			throw error(403, 'Unauthorized');
		}

		const data = await request.formData();
		const videoId = (data.get('videoId') as string)?.trim() || '';
		if (!isValidVideoId(videoId)) {
			return fail(400, { error: 'Enter a valid 11-character YouTube videoId.' });
		}

		const { DB, STREAM_CACHE, YOUTUBE_COOKIE } = getBindings(platform);
		const dbCookie = await getSystemSetting(DB, 'youtube_cookie');
		const effectiveCookie = YOUTUBE_COOKIE || dbCookie || undefined;

		try {
			const resolved = await resolveStream(videoId, STREAM_CACHE, true, effectiveCookie);
			return {
				success: true,
				message: `Stream check for ${videoId}: resolved itag ${resolved.itag ?? '?'} (${resolved.codec ?? 'unknown'}).`,
				streamCheck: {
					videoId,
					count: 1,
					candidates: [
						{
							itag: resolved.itag ?? null,
							codec: resolved.codec ?? 'unknown',
							mimeType: resolved.mimeType ?? 'unknown',
							bitrate: resolved.bitrate ?? 0
						}
					]
				}
			};
		} catch (err: any) {
			return fail(500, { error: `Stream check failed: ${err?.message || 'Unknown error'}` });
		}
	}
};

