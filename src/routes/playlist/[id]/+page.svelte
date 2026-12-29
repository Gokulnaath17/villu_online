<script lang="ts">
	import { page } from '$app/state';
	import { playerStore } from '#lib/stores/player.svelte';
	import { queueStore } from '#lib/stores/queue.svelte';
	import { libraryStore } from '#lib/stores/library.svelte';
	import TrackCard from '#lib/components/TrackCard.svelte';
	import VilluLogo from '#lib/components/VilluLogo.svelte';
	import { PERSONAL_STORAGE_PLAYLIST_ID } from '#lib/track-id';
	import type { Playlist } from '#lib/types';
	import { Play, Shuffle, Music, ArrowLeft, RefreshCw, HardDrive } from '@lucide/svelte';

	let playlist = $state<Playlist | null>(null);
	let isLoading = $state(true);
	let isRefreshing = $state(false);
	let playlistId = $derived(page.params.id);
	let isStoragePlaylist = $derived(playlistId === PERSONAL_STORAGE_PLAYLIST_ID || !!playlist?.isReadOnly);

	async function loadPlaylist(id: string | undefined, forceRefresh = false) {
		if (!id) return;
		if (forceRefresh) {
			isRefreshing = true;
		} else {
			isLoading = true;
		}
		try {
			const query = forceRefresh ? '?refresh=true' : '';
			const res = await fetch(`/api/playlists/${id}${query}`);
			if (res.ok) {
				const loaded = (await res.json()) as Playlist;
				playlist = loaded;
				if (id === PERSONAL_STORAGE_PLAYLIST_ID) {
					libraryStore.loadStoragePlaylist(false);
				}
			} else {
				playlist = null;
			}
		} catch (err) {
			console.error('Failed to load playlist:', err);
			if (!forceRefresh) playlist = null;
		} finally {
			isLoading = false;
			isRefreshing = false;
		}
	}

	$effect(() => {
		const id = playlistId;
		loadPlaylist(id, false);
	});

	function playAll() {
		if (playlist?.tracks && playlist.tracks.length > 0) {
			playerStore.playTrack(playlist.tracks[0], playlist.tracks, 0);
		}
	}

	function shuffleAll() {
		if (!playlist?.tracks || playlist.tracks.length === 0) return;
		const startIdx = Math.floor(Math.random() * playlist.tracks.length);
		if (!queueStore.isShuffle) queueStore.toggleShuffle();
		playerStore.playTrack(playlist.tracks[startIdx], playlist.tracks, startIdx);
	}

	async function removeTrack(videoId: string) {
		if (!playlist || isStoragePlaylist) return;
		await libraryStore.removeTrackFromPlaylist(playlist.id, videoId);
		await loadPlaylist(playlist.id, false);
	}
</script>

{#if isLoading}
	<div class="space-y-6">
		<div class="h-48 rounded-3xl skeleton-warm"></div>
		<div class="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
			{#each [0, 1, 2, 3] as i}
				<div class="h-[68px] rounded-2xl skeleton-warm"></div>
			{/each}
		</div>
	</div>
{:else if playlist}
	<div class="space-y-7 sm:space-y-8 animate-in fade-in duration-200">
		<a
			href="/library"
			class="inline-flex items-center gap-1.5 text-xs font-semibold text-sand hover:text-brass transition-colors"
		>
			<ArrowLeft class="w-3.5 h-3.5" />
			Back to Library
		</a>

		<!-- Editorial Playlist Header -->
		<div class="relative overflow-hidden flex flex-col sm:flex-row items-center sm:items-end gap-5 sm:gap-7 p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-[#231914] via-[#17120f] to-[#120e0c] border border-parchment/[0.08] shadow-xl">
			<div class="pointer-events-none absolute -right-12 -top-12 w-56 h-56 rounded-full bg-brass/[0.08] blur-3xl"></div>

			<div class="relative z-10 w-32 h-32 sm:w-44 sm:h-44 rounded-2xl bg-obsidian flex items-center justify-center overflow-hidden shadow-2xl shrink-0 ring-1 ring-brass/20">
				{#if playlist.coverUrl}
					<img src={playlist.coverUrl} alt={playlist.name} class="w-full h-full object-cover" />
				{:else if isStoragePlaylist}
					<HardDrive class="w-16 h-16 text-brass/80" />
				{:else}
					<VilluLogo variant="mark" class="w-24 h-24 opacity-80" />
				{/if}
			</div>

			<div class="relative z-10 space-y-2.5 text-center sm:text-left flex-1 min-w-0">
				<span class="text-[11px] font-bold uppercase tracking-[0.2em] text-brass">
					{isStoragePlaylist ? 'Personal Storage' : 'Playlist'}
				</span>
				<h2 class="font-display text-3xl sm:text-4xl font-semibold text-parchment truncate">
					{playlist.name}
				</h2>
				{#if playlist.description}
					<p class="text-xs sm:text-sm text-sand max-w-xl">{playlist.description}</p>
				{/if}
				<div class="text-xs text-ash font-medium tabular-nums">
					<span>{playlist.tracks?.length || 0} {playlist.tracks?.length === 1 ? 'song' : 'songs'}</span>
				</div>
			</div>
		</div>

		<!-- Action Buttons -->
		<div class="flex items-center flex-wrap gap-2.5">
			<button
				type="button"
				class="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-brass hover:bg-brass-bright text-obsidian font-bold text-xs sm:text-sm transition-all shadow-lg shadow-brass/20 hover:scale-105 active:scale-95 disabled:opacity-45 disabled:hover:scale-100"
				onclick={playAll}
				disabled={!playlist.tracks || playlist.tracks.length === 0}
			>
				<Play class="w-4 h-4 fill-obsidian translate-x-[1px]" />
				Play All
			</button>

			<button
				type="button"
				class="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-parchment/[0.06] hover:bg-parchment/[0.11] border border-parchment/10 text-parchment font-semibold text-xs sm:text-sm transition-all disabled:opacity-45"
				onclick={shuffleAll}
				disabled={!playlist.tracks || playlist.tracks.length === 0}
			>
				<Shuffle class="w-4 h-4 text-brass" />
				Shuffle
			</button>

			{#if isStoragePlaylist}
				<button
					type="button"
					class="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-parchment/[0.04] hover:bg-parchment/[0.09] border border-parchment/10 text-sand hover:text-parchment font-semibold text-xs sm:text-sm transition-all disabled:opacity-50"
					onclick={() => loadPlaylist(playlist!.id, true)}
					disabled={isRefreshing}
					title="Check bucket for newly uploaded songs"
				>
					<RefreshCw class="w-3.5 h-3.5 {isRefreshing ? 'animate-spin text-brass' : ''}" />
					{isRefreshing ? 'Refreshing...' : 'Refresh'}
				</button>
			{/if}
		</div>

		<!-- Tracks List (uses clean inline onRemove slot — zero overlap on mobile!) -->
		{#if !playlist.tracks || playlist.tracks.length === 0}
			<div class="py-16 flex flex-col items-center justify-center text-center text-sand">
				<Music class="w-10 h-10 mb-3 text-ash stroke-1" />
				<p class="font-display text-lg text-parchment">
					{isStoragePlaylist ? 'No audio files found in bucket' : 'This playlist is empty'}
				</p>
				<p class="text-xs text-ash mt-1">
					{isStoragePlaylist
						? 'Upload audio files to your Backblaze bucket and tap Refresh.'
						: 'Search for songs and add them via the track options menu.'}
				</p>
			</div>
		{:else}
			<div class="grid grid-cols-1 lg:grid-cols-2 gap-x-4 gap-y-1.5">
				{#each playlist.tracks as track, idx}
					<TrackCard
						{track}
						index={idx}
						queueContext={playlist.tracks}
						showIndex={true}
						onRemove={isStoragePlaylist ? undefined : () => removeTrack(track.videoId)}
					/>
				{/each}
			</div>
		{/if}
	</div>
{:else}
	<div class="py-20 flex flex-col items-center justify-center text-center text-sand">
		<p class="font-display text-xl text-parchment">Playlist not found</p>
		<a href="/library" class="text-xs font-semibold text-brass hover:text-brass-bright mt-2">
			Return to Library
		</a>
	</div>
{/if}
