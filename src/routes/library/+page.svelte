<script lang="ts">
	import { onMount } from 'svelte';
	import { libraryStore } from '#lib/stores/library.svelte';
	import { playerStore } from '#lib/stores/player.svelte';
	import { queueStore } from '#lib/stores/queue.svelte';
	import TrackCard from '#lib/components/TrackCard.svelte';
	import VilluLogo from '#lib/components/VilluLogo.svelte';
	import { PERSONAL_STORAGE_PLAYLIST_ID } from '#lib/track-id';
	import { Heart, ListMusic, History, Play, Plus, Shuffle, HardDrive } from '@lucide/svelte';

	let activeTab = $state<'liked' | 'playlists' | 'history'>('liked');
	let isCreatingPlaylist = $state(false);
	let newPlaylistName = $state('');

	let likedTracks = $derived(libraryStore.likedTracks);
	let playlists = $derived(libraryStore.playlists);
	let storagePlaylist = $derived(libraryStore.storagePlaylist);
	let history = $derived(libraryStore.history);

	onMount(() => {
		libraryStore.loadAll();
	});

	function playAllLiked() {
		if (likedTracks.length > 0) {
			playerStore.playTrack(likedTracks[0], likedTracks, 0);
		}
	}

	function shuffleLiked() {
		if (likedTracks.length === 0) return;
		const startIdx = Math.floor(Math.random() * likedTracks.length);
		if (!queueStore.isShuffle) queueStore.toggleShuffle();
		playerStore.playTrack(likedTracks[startIdx], likedTracks, startIdx);
	}

	async function handleCreatePlaylist(e: SubmitEvent) {
		e.preventDefault();
		if (!newPlaylistName.trim()) return;
		await libraryStore.createPlaylist(newPlaylistName.trim());
		newPlaylistName = '';
		isCreatingPlaylist = false;
	}
</script>

<div class="space-y-7 sm:space-y-8 animate-in fade-in duration-200">
	<!-- Library Header & Tabs -->
	<div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-parchment/[0.07] pb-5">
		<div>
			<p class="text-[11px] uppercase tracking-[0.2em] text-brass/80 font-semibold">Collection</p>
			<h2 class="font-display text-2xl sm:text-3xl lg:text-4xl font-semibold text-parchment mt-1">
				Your Library
			</h2>
			<p class="text-xs sm:text-sm text-sand mt-1">Saved favorites, playlists, and listening trail</p>
		</div>

		<!-- Segmented Tabs -->
		<div class="inline-flex rounded-2xl bg-kudam p-1 border border-parchment/[0.07] overflow-x-auto no-scrollbar self-start sm:self-auto">
			<button
				type="button"
				class="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap {activeTab === 'liked'
					? 'bg-brass/[0.16] text-brass-bright shadow-sm'
					: 'text-sand hover:text-parchment'}"
				onclick={() => (activeTab = 'liked')}
			>
				<Heart class="w-3.5 h-3.5 {activeTab === 'liked' ? 'text-kumkum fill-kumkum' : ''}" />
				Liked <span class="tabular-nums opacity-75">({likedTracks.length})</span>
			</button>
			<button
				type="button"
				class="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap {activeTab === 'playlists'
					? 'bg-brass/[0.16] text-brass-bright shadow-sm'
					: 'text-sand hover:text-parchment'}"
				onclick={() => (activeTab = 'playlists')}
			>
				<ListMusic class="w-3.5 h-3.5" />
				Playlists <span class="tabular-nums opacity-75">({playlists.length + (storagePlaylist ? 1 : 0)})</span>
			</button>
			<button
				type="button"
				class="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap {activeTab === 'history'
					? 'bg-brass/[0.16] text-brass-bright shadow-sm'
					: 'text-sand hover:text-parchment'}"
				onclick={() => (activeTab = 'history')}
			>
				<History class="w-3.5 h-3.5" />
				History
			</button>
		</div>
	</div>

	<!-- Tab 1: Liked Songs -->
	{#if activeTab === 'liked'}
		<div class="space-y-6">
			<div class="relative overflow-hidden flex flex-col sm:flex-row sm:items-center gap-5 p-5 sm:p-7 rounded-3xl bg-gradient-to-r from-[#2c1512] via-[#1d1412] to-[#15110f] border border-kumkum/20 shadow-xl">
				<div class="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-gradient-to-br from-kumkum to-terracotta flex items-center justify-center shadow-xl shadow-kumkum/25 shrink-0">
					<Heart class="w-10 h-10 text-parchment fill-parchment" />
				</div>
				<div class="space-y-2">
					<h3 class="font-display text-2xl font-semibold text-parchment">Liked Songs</h3>
					<p class="text-xs sm:text-sm text-sand tabular-nums">
						{likedTracks.length} {likedTracks.length === 1 ? 'track' : 'tracks'} favorited
					</p>
					{#if likedTracks.length > 0}
						<div class="flex items-center gap-2 pt-1">
							<button
								type="button"
								class="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-kumkum hover:bg-kumkum-bright text-parchment font-bold text-xs transition-colors shadow-lg shadow-kumkum/25"
								onclick={playAllLiked}
							>
								<Play class="w-3.5 h-3.5 fill-parchment translate-x-[0.5px]" />
								Play All
							</button>
							<button
								type="button"
								class="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-parchment/[0.07] hover:bg-parchment/[0.12] border border-parchment/10 text-parchment font-semibold text-xs transition-colors"
								onclick={shuffleLiked}
							>
								<Shuffle class="w-3.5 h-3.5 text-brass" />
								Shuffle
							</button>
						</div>
					{/if}
				</div>
			</div>

			{#if likedTracks.length === 0}
				<div class="py-16 flex flex-col items-center justify-center text-center text-sand">
					<Heart class="w-9 h-9 mb-3 stroke-1 text-ash" />
					<p class="font-display text-lg text-parchment">No liked songs yet</p>
					<p class="text-xs text-ash mt-1">Tap the heart on any song to keep it close.</p>
				</div>
			{:else}
				<div class="grid grid-cols-1 lg:grid-cols-2 gap-x-4 gap-y-1.5">
					{#each likedTracks as track, idx}
						<TrackCard {track} index={idx} queueContext={likedTracks} showIndex={true} />
					{/each}
				</div>
			{/if}
		</div>

	<!-- Tab 2: Playlists -->
	{:else if activeTab === 'playlists'}
		<div class="space-y-6">
			<div class="flex items-center justify-between gap-3">
				<h3 class="font-display text-lg font-semibold text-parchment">Your Playlists</h3>
				<button
					type="button"
					class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-brass hover:bg-brass-bright text-obsidian font-bold text-xs transition-colors shadow-sm"
					onclick={() => (isCreatingPlaylist = !isCreatingPlaylist)}
				>
					<Plus class="w-3.5 h-3.5" />
					New Playlist
				</button>
			</div>

			{#if isCreatingPlaylist}
				<form onsubmit={handleCreatePlaylist} class="p-5 rounded-2xl bg-kudam border border-brass/25 max-w-md space-y-3 animate-in fade-in duration-150">
					<h4 class="font-display text-base font-semibold text-parchment">Create Playlist</h4>
					<input
						type="text"
						bind:value={newPlaylistName}
						placeholder="Give your playlist a name..."
						class="w-full bg-obsidian border border-parchment/10 rounded-xl px-3.5 py-2.5 text-sm text-parchment placeholder-ash focus:outline-none focus:border-brass/60"
					/>
					<div class="flex justify-end gap-2">
						<button
							type="button"
							class="px-3.5 py-2 text-xs text-sand hover:text-parchment"
							onclick={() => (isCreatingPlaylist = false)}
						>
							Cancel
						</button>
						<button
							type="submit"
							class="px-4 py-2 text-xs font-bold bg-brass text-obsidian rounded-xl hover:bg-brass-bright transition-colors"
						>
							Create
						</button>
					</div>
				</form>
			{/if}

			{#if playlists.length === 0 && !storagePlaylist}
				<div class="py-16 flex flex-col items-center justify-center text-center text-sand">
					<ListMusic class="w-9 h-9 mb-3 stroke-1 text-ash" />
					<p class="font-display text-lg text-parchment">No playlists yet</p>
					<p class="text-xs text-ash mt-1">Create your first custom playlist above.</p>
				</div>
			{:else}
				<div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5 sm:gap-5">
					{#if storagePlaylist}
						<a
							href="/playlist/{PERSONAL_STORAGE_PLAYLIST_ID}"
							class="group p-3 sm:p-4 rounded-2xl bg-kudam/70 hover:bg-kudam-hover border border-brass/15 hover:border-brass/35 transition-all duration-200 block text-left"
						>
							<div class="relative w-full aspect-square rounded-xl bg-obsidian flex items-center justify-center mb-3 overflow-hidden shadow-md ring-1 ring-brass/20 group-hover:scale-[1.02] transition-transform">
								{#if storagePlaylist.coverUrl}
									<img src={storagePlaylist.coverUrl} alt={storagePlaylist.name} class="w-full h-full object-cover" />
								{:else}
									<HardDrive class="w-12 h-12 text-brass/75" />
								{/if}
							</div>
							<h4 class="text-sm font-semibold text-parchment truncate">{storagePlaylist.name}</h4>
							<p class="text-xs text-sand mt-0.5 tabular-nums flex items-center gap-1.5">
								<span>{storagePlaylist.tracksCount || 0} {storagePlaylist.tracksCount === 1 ? 'track' : 'tracks'}</span>
								<span class="text-ash">•</span>
								<span class="text-brass/80">Storage</span>
							</p>
						</a>
					{/if}
					{#each playlists as pl}
						<a
							href="/playlist/{pl.id}"
							class="group p-3 sm:p-4 rounded-2xl bg-kudam/70 hover:bg-kudam-hover border border-parchment/[0.06] hover:border-brass/25 transition-all duration-200 block text-left"
						>
							<div class="w-full aspect-square rounded-xl bg-obsidian flex items-center justify-center mb-3 overflow-hidden shadow-md ring-1 ring-parchment/[0.07] group-hover:scale-[1.02] transition-transform">
								{#if pl.coverUrl}
									<img src={pl.coverUrl} alt={pl.name} class="w-full h-full object-cover" />
								{:else}
									<VilluLogo variant="mark" class="w-16 h-16 opacity-65 group-hover:opacity-100 transition-opacity" />
								{/if}
							</div>
							<h4 class="text-sm font-semibold text-parchment truncate">{pl.name}</h4>
							<p class="text-xs text-sand mt-0.5 tabular-nums">{pl.tracksCount || 0} tracks</p>
						</a>
					{/each}
				</div>
			{/if}
		</div>

	<!-- Tab 3: History -->
	{:else if activeTab === 'history'}
		<div class="space-y-4">
			<div class="flex items-center justify-between">
				<h3 class="font-display text-lg font-semibold text-parchment">Listening History</h3>
				{#if history.length > 0}
					<button
						type="button"
						class="text-xs font-semibold text-sand hover:text-brass flex items-center gap-1.5 transition-colors"
						onclick={() => playerStore.playTrack(history[0], history, 0)}
					>
						<Play class="w-3.5 h-3.5 fill-current" />
						Play History
					</button>
				{/if}
			</div>

			{#if history.length === 0}
				<div class="py-16 flex flex-col items-center justify-center text-center text-sand">
					<History class="w-9 h-9 mb-3 stroke-1 text-ash" />
					<p class="font-display text-lg text-parchment">No listening history yet</p>
					<p class="text-xs text-ash mt-1">Songs you play will show up here automatically.</p>
				</div>
			{:else}
				<div class="grid grid-cols-1 lg:grid-cols-2 gap-x-4 gap-y-1.5">
					{#each history as track, idx}
						<TrackCard {track} index={idx} queueContext={history} showIndex={true} />
					{/each}
				</div>
			{/if}
		</div>
	{/if}
</div>
