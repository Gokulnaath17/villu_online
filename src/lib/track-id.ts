export const B2_TRACK_PREFIX = 'b2_';
export const PERSONAL_STORAGE_PLAYLIST_ID = 'personal-object-storage';
export const PERSONAL_STORAGE_PLAYLIST_NAME = 'Personal Object Storage';
export const PERSONAL_STORAGE_COVER = '/covers/personal-storage.svg';

export function isYouTubeVideoId(id: unknown): id is string {
	return typeof id === 'string' && /^[a-zA-Z0-9_-]{11}$/.test(id);
}

export function isB2TrackId(id: unknown): id is string {
	return typeof id === 'string' && /^b2_[a-f0-9]{24}$/.test(id);
}

export function isValidTrackId(id: unknown): id is string {
	return isYouTubeVideoId(id) || isB2TrackId(id);
}
