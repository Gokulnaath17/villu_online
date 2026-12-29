import { env as cfEnv } from 'cloudflare:workers';

export interface B2EnvConfig {
	B2_KEY_ID?: string;
	B2_KEY_NAME?: string;
	B2_APPLICATION_KEY?: string;
	B2_BUCKET_NAME?: string;
	B2_BUCKET_ID?: string;
}

export function getBindings(platform?: App.Platform) {
	const e = (platform?.env || cfEnv || {}) as any;
	return {
		DB: e.DB as D1Database,
		STREAM_CACHE: e.STREAM_CACHE as KVNamespace,
		YOUTUBE_COOKIE: e.YOUTUBE_COOKIE as string | undefined,
		B2_KEY_ID: e.B2_KEY_ID as string | undefined,
		B2_KEY_NAME: e.B2_KEY_NAME as string | undefined,
		B2_APPLICATION_KEY: e.B2_APPLICATION_KEY as string | undefined,
		B2_BUCKET_NAME: e.B2_BUCKET_NAME as string | undefined,
		B2_BUCKET_ID: e.B2_BUCKET_ID as string | undefined
	};
}
