<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { carRideStore } from '#lib/stores/car-ride.svelte';
	import { playerStore } from '#lib/stores/player.svelte';
	import { queueStore } from '#lib/stores/queue.svelte';
	import { formatTime } from '#lib/utils';
	import VilluLogo from '#lib/components/VilluLogo.svelte';
	import type { SongTrack } from '#lib/types';
	import {
		ArrowLeft,
		Car,
		Play,
		Pause,
		SkipBack,
		SkipForward,
		Search,
		SlidersHorizontal,
		X,
		Heart,
		Shuffle,
		Repeat,
		Loader2,
		Check,
		Plus,
		Music
	} from '@lucide/svelte';

	let isSearchOpen = $state(false);
	let isPrefsOpen = $state(false);
	let isDraggingScrubber = $state(false);
	let scrubPercent = $state(0);

	let searchQuery = $state('');
	let searchResults = $state<SongTrack[]>([]);
	let isSearching = $state(false);
	let searchError = $state<string | null>(null);
	let recentlyAddedIds = $state<Set<string>>(new Set());
	let toastMessage = $state<string | null>(null);
	let toastTimer: ReturnType<typeof setTimeout> | null = null;
	let searchInputEl = $state<HTMLInputElement | null>(null);

	let currentTrack = $derived(playerStore.currentTrack);
	let isPlaying = $derived(playerStore.isPlaying);
	let isLoading = $derived(playerStore.isLoading || (carRideStore.isLoading && !currentTrack));
	let activePool = $derived(carRideStore.activePool);
	let sourceLabel = $derived(carRideStore.getSourceLabel(currentTrack?.videoId));
	let duplicatesMerged = $derived(Math.max(0, carRideStore.totalRawCount - activePool.length));
	let activeBanner = $derived(toastMessage || playerStore.skippedNotice);

	let progressPercent = $derived(
		isDraggingScrubber
			? scrubPercent
			: playerStore.duration > 0
				? (playerStore.position / playerStore.duration) * 100
				: 0
	);

	onMount(() => {
		carRideStore.enterAndAutoStart();

		function handleKeyDown(e: KeyboardEvent) {
			if (e.key === 'Escape' && (isSearchOpen || isPrefsOpen)) {
				isSearchOpen = false;
				isPrefsOpen = false;
			}
		}

		window.addEventListener('keydown', handleKeyDown);
		return () => {
			window.removeEventListener('keydown', handleKeyDown);
			if (toastTimer) clearTimeout(toastTimer);
			carRideStore.exitCarMode();
		};
	});

	function showToast(msg: string) {
		if (toastTimer) clearTimeout(toastTimer);
		toastMessage = msg;
		toastTimer = setTimeout(() => {
			toastMessage = null;
			toastTimer = null;
		}, 2600);
	}

	function handleExit() {
		carRideStore.exitCarMode();
		goto('/');
	}

	function openSearch() {
		isPrefsOpen = false;
		isSearchOpen = true;
		setTimeout(() => searchInputEl?.focus(), 60);
	}

	function openPrefs() {
		isSearchOpen = false;
		isPrefsOpen = true;
	}

	function handleScrubberInput(e: Event) {
		const target = e.target as HTMLInputElement;
		scrubPercent = parseFloat(target.value);
	}

	function handleScrubberChange(e: Event) {
		const target = e.target as HTMLInputElement;
		const pct = parseFloat(target.value);
		playerStore.seek((pct / 100) * playerStore.duration);
		isDraggingScrubber = false;
	}

	async function handleTapToStart() {
		if (currentTrack) {
			await playerStore.resume();
		} else if (activePool.length > 0) {
			const startIdx = carRideStore.prefs.shuffle
				? Math.floor(Math.random() * activePool.length)
				: 0;
			await playerStore.playTrack(activePool[startIdx], activePool, startIdx, {
				disableRadio: true
			});
		}
	}

	async function handleSearchSubmit(e: SubmitEvent) {
		e.preventDefault();
		const q = searchQuery.trim();
		if (!q) return;

		isSearching = true;
		searchError = null;
		try {
			const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
			if (!res.ok) throw new Error('Search failed');
			searchResults = (await res.json()) as SongTrack[];
		} catch {
			searchError = 'Could not search right now';
			searchResults = [];
		} finally {
			isSearching = false;
		}
	}

	async function handleAddResult(track: SongTrack) {
		const result = await carRideStore.addSearchTrackToQueue(track);
		const nextSet = new Set(recentlyAddedIds);
		nextSet.add(track.videoId);
		recentlyAddedIds = nextSet;

		showToast(result === 'playing' ? `Playing: ${track.title}` : `Added to queue: ${track.title}`);

		setTimeout(() => {
			const updated = new Set(recentlyAddedIds);
			updated.delete(track.videoId);
			recentlyAddedIds = updated;
		}, 1800);
	}
</script>

<svelte:head>
	<title>Car Mode — Villu Online</title>
</svelte:head>

<div class="relative h-dvh w-full bg-obsidian text-parchment flex flex-col justify-between overflow-hidden select-none pt-safe pb-safe">
	<!-- Warm low-glare cockpit ambient glows -->
	<div class="pointer-events-none absolute -top-44 left-1/2 -translate-x-1/2 w-[30rem] h-[30rem] bg-brass/[0.09] rounded-full blur-3xl"></div>
	<div class="pointer-events-none absolute -bottom-44 right-1/4 w-[28rem] h-[28rem] bg-kumkum/[0.07] rounded-full blur-3xl"></div>

	<!-- Minimal Top Bar -->
	<header class="relative z-10 flex items-center justify-between px-4 sm:px-8 h-16 sm:h-20 shrink-0">
		<button
			type="button"
			onclick={handleExit}
			class="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-parchment/[0.06] hover:bg-parchment/[0.12] border border-parchment/[0.09] text-parchment text-xs sm:text-sm font-semibold transition-all active:scale-95 min-h-[44px]"
			title="Exit Car Mode"
		>
			<ArrowLeft class="w-4 h-4 sm:w-5 sm:h-5" />
			<span>Exit</span>
		</button>

		<div class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-stage/90 border border-brass/25 backdrop-blur-md">
			<span class="w-2 h-2 rounded-full {isPlaying ? 'bg-brass animate-pulse' : 'bg-ash'}"></span>
			<Car class="w-4 h-4 text-brass" />
			<span class="text-xs sm:text-sm font-semibold tracking-tight text-parchment">Car Mode</span>
		</div>

		<div class="flex items-center gap-2">
			<button
				type="button"
				onclick={openSearch}
				class="w-11 h-11 rounded-full bg-parchment/[0.06] hover:bg-parchment/[0.12] border border-parchment/[0.09] text-parchment flex items-center justify-center transition-all active:scale-95"
				title="Search to add to queue"
				aria-label="Search to add to queue"
			>
				<Search class="w-5 h-5" />
			</button>
			<button
				type="button"
				onclick={openPrefs}
				class="w-11 h-11 rounded-full bg-parchment/[0.06] hover:bg-parchment/[0.12] border border-parchment/[0.09] text-parchment flex items-center justify-center transition-all active:scale-95"
				title="Car Mode Preferences"
				aria-label="Car Mode Preferences"
			>
				<SlidersHorizontal class="w-5 h-5" />
			</button>
		</div>
	</header>

	<!-- Subtle Floating Toast -->
	{#if activeBanner}
		<div class="absolute top-20 left-1/2 -translate-x-1/2 z-30 max-w-[90vw] pointer-events-none animate-in fade-in duration-150">
			<div class="px-4 py-2 rounded-full bg-kudam/95 border border-brass/30 backdrop-blur-xl shadow-2xl text-xs sm:text-sm font-medium text-parchment truncate">
				{activeBanner}
			</div>
		</div>
	{/if}

	<!-- Main Minimal Stage -->
	<div class="relative z-10 flex-1 flex flex-col items-center justify-center px-6 sm:px-10 gap-5 sm:gap-7 min-h-0">
		{#if !carRideStore.hasLoaded && carRideStore.isLoading && !currentTrack}
			<div class="flex flex-col items-center gap-4 text-sand">
				<Loader2 class="w-10 h-10 animate-spin text-brass" />
				<p class="text-sm font-medium tracking-wide">Starting your drive...</p>
			</div>
		{:else if !currentTrack}
			<div class="flex flex-col items-center text-center max-w-sm gap-5">
				<div class="w-24 h-24 rounded-3xl bg-stage border border-brass/25 flex items-center justify-center shadow-2xl">
					<Music class="w-10 h-10 text-brass/70" />
				</div>
				<div class="space-y-1.5">
					<h1 class="font-display text-2xl font-semibold text-parchment">No songs selected</h1>
					<p class="text-sm text-sand">
						Pick Liked Songs or playlists in Preferences, or search to add songs to your drive queue.
					</p>
				</div>
				<div class="flex items-center gap-3 pt-1">
					<button
						type="button"
						onclick={openPrefs}
						class="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-brass hover:bg-brass-bright text-obsidian font-bold text-sm transition-all active:scale-95 shadow-lg shadow-brass/20"
					>
						<SlidersHorizontal class="w-4 h-4" />
						Preferences
					</button>
					<button
						type="button"
						onclick={openSearch}
						class="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-parchment/10 hover:bg-parchment/15 text-parchment font-semibold text-sm transition-all active:scale-95"
					>
						<Search class="w-4 h-4" />
						Search
					</button>
				</div>
			</div>
		{:else}
			<!-- Large Artwork -->
			<div class="relative w-[min(64vw,290px)] max-h-[38dvh] aspect-square rounded-3xl overflow-hidden shadow-2xl shadow-black/80 ring-1 ring-brass/25 bg-kudam shrink-0">
				<img
					src={currentTrack.thumbnail}
					alt={currentTrack.title}
					class="w-full h-full object-cover transition-transform duration-700 {isPlaying ? 'scale-[1.03]' : 'scale-100'}"
				/>
				<div class="absolute inset-0 bg-gradient-to-t from-obsidian/40 via-transparent to-transparent"></div>
			</div>

			<!-- Track Title / Artist / Source -->
			<div class="w-full max-w-xl text-center space-y-1.5 min-w-0">
				<p class="text-[11px] uppercase tracking-[0.2em] text-brass font-semibold truncate">
					{sourceLabel}
				</p>
				<h1 class="font-display text-2xl sm:text-3xl font-semibold text-parchment tracking-tight line-clamp-2 leading-tight">
					{currentTrack.title}
				</h1>
				<p class="text-sm sm:text-base text-sand truncate">
					{currentTrack.artist}
				</p>
			</div>

			<!-- Minimal Bow-String Scrubber -->
			<div class="w-full max-w-xl space-y-1.5">
				<div class="relative w-full group py-2.5 cursor-pointer">
					<div class="w-full h-1.5 bg-parchment/[0.12] group-hover:h-2 rounded-full overflow-hidden transition-[height]">
						<div
							class="h-full bow-progress rounded-full"
							style="width: {Math.max(0, Math.min(100, progressPercent))}%"
						></div>
					</div>
					<input
						type="range"
						min="0"
						max="100"
						step="0.1"
						value={progressPercent}
						oninput={handleScrubberInput}
						onchange={handleScrubberChange}
						onmousedown={() => (isDraggingScrubber = true)}
						ontouchstart={() => (isDraggingScrubber = true)}
						class="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
						aria-label="Seek progress"
					/>
				</div>
				<div class="flex justify-between text-xs font-mono tabular-nums text-sand">
					<span>{formatTime(playerStore.position)}</span>
					<span>{formatTime(playerStore.duration)}</span>
				</div>
			</div>

			{#if playerStore.autoplayBlocked && !isPlaying}
				<button
					type="button"
					onclick={handleTapToStart}
					class="inline-flex items-center gap-2.5 px-6 py-3 rounded-full bg-brass hover:bg-brass-bright text-obsidian text-sm font-bold shadow-xl shadow-brass/25 transition-all active:scale-95"
				>
					<Play class="w-4 h-4 fill-obsidian translate-x-[1px]" />
					Tap to Start
				</button>
			{/if}
		{/if}
	</div>

	<!-- Oversized Night-Drive Controls -->
	<footer class="relative z-10 shrink-0 px-6 pb-7 pt-3 sm:pb-10">
		{#if currentTrack}
			<div class="max-w-md mx-auto flex items-center justify-center gap-7 sm:gap-10">
				<button
					type="button"
					onclick={() => playerStore.skipPrevious()}
					class="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-parchment/[0.06] hover:bg-parchment/[0.12] border border-parchment/[0.09] text-parchment flex items-center justify-center transition-all active:scale-95"
					title="Previous"
					aria-label="Previous track"
				>
					<SkipBack class="w-8 h-8 sm:w-9 sm:h-9 fill-current" />
				</button>

				<button
					type="button"
					onclick={() => playerStore.togglePlay()}
					class="w-[84px] h-[84px] sm:w-24 sm:h-24 rounded-full bg-brass hover:bg-brass-bright text-obsidian shadow-2xl shadow-brass/25 flex items-center justify-center transition-all hover:scale-105 active:scale-95"
					title={isPlaying ? 'Pause' : 'Play'}
					aria-label={isPlaying ? 'Pause' : 'Play'}
				>
					{#if isLoading}
						<Loader2 class="w-9 h-9 sm:w-10 sm:h-10 animate-spin text-obsidian" />
					{:else if isPlaying}
						<Pause class="w-9 h-9 sm:w-10 sm:h-10 fill-obsidian" />
					{:else}
						<Play class="w-9 h-9 sm:w-10 sm:h-10 fill-obsidian translate-x-[2px]" />
					{/if}
				</button>

				<button
					type="button"
					onclick={() => playerStore.skipNext()}
					class="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-parchment/[0.06] hover:bg-parchment/[0.12] border border-parchment/[0.09] text-parchment flex items-center justify-center transition-all active:scale-95"
					title="Next"
					aria-label="Next track"
				>
					<SkipForward class="w-8 h-8 sm:w-9 sm:h-9 fill-current" />
				</button>
			</div>

			<div class="mt-5 flex items-center justify-center gap-3 text-[11px] font-mono tabular-nums text-sand">
				<span class="inline-flex items-center gap-1">
					<Repeat class="w-3 h-3 text-brass" />
					Repeat All
				</span>
				<span class="text-ash">•</span>
				<span>{queueStore.tracks.length} {queueStore.tracks.length === 1 ? 'song' : 'songs'}</span>
				{#if carRideStore.prefs.shuffle}
					<span class="text-ash">•</span>
					<span class="inline-flex items-center gap-1 text-brass">
						<Shuffle class="w-3 h-3" />
						Shuffle
					</span>
				{/if}
			</div>
		{/if}
	</footer>

	<!-- Drawer Backdrop -->
	{#if isSearchOpen || isPrefsOpen}
		<button
			type="button"
			class="fixed inset-0 z-40 bg-black/65 backdrop-blur-[2px] animate-in fade-in duration-150"
			aria-label="Close panel"
			onclick={() => {
				isSearchOpen = false;
				isPrefsOpen = false;
			}}
		></button>
	{/if}

	<!-- Search Drawer -->
	{#if isSearchOpen}
		<aside
			aria-label="Add song to queue"
			class="fixed inset-y-0 right-0 z-50 h-dvh w-full sm:w-[420px] bg-stage/98 backdrop-blur-2xl border-l border-parchment/10 shadow-2xl flex flex-col pt-safe pb-safe animate-in slide-in-from-right duration-200"
		>
			<div class="flex items-center justify-between px-5 py-4 border-b border-parchment/[0.08] shrink-0">
				<div>
					<h2 class="font-display text-lg font-semibold text-parchment flex items-center gap-2">
						<Search class="w-4 h-4 text-brass" />
						Add to Queue
					</h2>
					<p class="text-xs text-sand mt-0.5">Tap any song to queue it</p>
				</div>
				<button
					type="button"
					onclick={() => (isSearchOpen = false)}
					class="w-10 h-10 rounded-xl flex items-center justify-center hover:bg-parchment/[0.08] text-sand hover:text-parchment transition-colors"
					aria-label="Close search"
				>
					<X class="w-5 h-5" />
				</button>
			</div>

			<form onsubmit={handleSearchSubmit} class="p-4 border-b border-parchment/[0.06] shrink-0">
				<div class="relative flex items-center gap-2">
					<div class="relative flex-1">
						<Search class="w-4 h-4 text-ash absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
						<input
							bind:this={searchInputEl}
							type="search"
							bind:value={searchQuery}
							placeholder="Search songs or artists..."
							class="w-full bg-kudam border border-parchment/10 rounded-full pl-10 pr-4 py-2.5 text-sm text-parchment placeholder-ash focus:outline-none focus:border-brass/60 focus:ring-2 focus:ring-brass/15 transition-all"
						/>
					</div>
					<button
						type="submit"
						class="px-4 py-2.5 rounded-full bg-brass hover:bg-brass-bright text-obsidian text-xs font-bold transition-colors shrink-0 disabled:opacity-50"
						disabled={isSearching || !searchQuery.trim()}
					>
						Go
					</button>
				</div>
			</form>

			<div class="flex-1 overflow-y-auto p-3 space-y-1.5">
				{#if isSearching}
					<div class="h-48 flex flex-col items-center justify-center gap-2 text-sand">
						<Loader2 class="w-6 h-6 animate-spin text-brass" />
						<span class="text-xs">Searching...</span>
					</div>
				{:else if searchError}
					<div class="h-48 flex flex-col items-center justify-center text-center text-sand px-6">
						<p class="text-sm">{searchError}</p>
					</div>
				{:else if searchResults.length === 0}
					<div class="h-48 flex flex-col items-center justify-center text-center text-sand px-6">
						<Search class="w-8 h-8 mb-2 stroke-1 text-ash" />
						<p class="text-sm font-medium text-parchment">Search for a track</p>
						<p class="text-xs text-ash mt-1">Results will be added straight to your queue</p>
					</div>
				{:else}
					{#each searchResults as track (track.videoId)}
						{@const justAdded = recentlyAddedIds.has(track.videoId)}
						<button
							type="button"
							onclick={() => handleAddResult(track)}
							class="w-full flex items-center gap-3 p-2.5 rounded-2xl hover:bg-parchment/[0.06] active:bg-parchment/[0.1] transition-all text-left group"
						>
							<div class="w-12 h-12 rounded-xl overflow-hidden shrink-0 bg-kudam shadow-md">
								<img src={track.thumbnail} alt={track.title} class="w-full h-full object-cover" loading="lazy" />
							</div>
							<div class="flex-1 min-w-0">
								<p class="text-sm font-semibold text-parchment truncate">{track.title}</p>
								<p class="text-xs text-sand truncate mt-0.5">{track.artist}</p>
							</div>
							<div
								class="w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-colors {justAdded
									? 'bg-leaf/20 text-leaf'
									: 'bg-parchment/[0.06] group-hover:bg-brass/20 text-sand group-hover:text-brass'}"
							>
								{#if justAdded}
									<Check class="w-4 h-4" />
								{:else}
									<Plus class="w-4 h-4" />
								{/if}
							</div>
						</button>
					{/each}
				{/if}
			</div>
		</aside>
	{/if}

	<!-- Preferences Drawer -->
	{#if isPrefsOpen}
		<aside
			aria-label="Car Mode Preferences"
			class="fixed inset-y-0 right-0 z-50 h-dvh w-full sm:w-[420px] bg-stage/98 backdrop-blur-2xl border-l border-parchment/10 shadow-2xl flex flex-col pt-safe pb-safe animate-in slide-in-from-right duration-200"
		>
			<div class="flex items-center justify-between px-5 py-4 border-b border-parchment/[0.08] shrink-0">
				<div>
					<h2 class="font-display text-lg font-semibold text-parchment flex items-center gap-2">
						<SlidersHorizontal class="w-4 h-4 text-brass" />
						Preferences
					</h2>
					<p class="text-xs text-sand mt-0.5">Saved locally on this device</p>
				</div>
				<button
					type="button"
					onclick={() => (isPrefsOpen = false)}
					class="w-10 h-10 rounded-xl flex items-center justify-center hover:bg-parchment/[0.08] text-sand hover:text-parchment transition-colors"
					aria-label="Close preferences"
				>
					<X class="w-5 h-5" />
				</button>
			</div>

			<div class="flex-1 overflow-y-auto p-4 space-y-6">
				<div class="space-y-2.5">
					<p class="px-1 text-[10px] uppercase tracking-[0.18em] font-semibold text-ash">Playback</p>

					<button
						type="button"
						onclick={() => carRideStore.toggleShuffle()}
						class="w-full flex items-center justify-between p-3.5 rounded-2xl bg-kudam/80 hover:bg-kudam-hover border border-parchment/[0.06] transition-colors text-left"
						role="switch"
						aria-checked={carRideStore.prefs.shuffle}
					>
						<div class="flex items-center gap-3 min-w-0">
							<div class="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 {carRideStore.prefs.shuffle ? 'bg-brass/20 text-brass' : 'bg-parchment/[0.06] text-sand'}">
								<Shuffle class="w-5 h-5" />
							</div>
							<div>
								<p class="text-sm font-semibold text-parchment">Shuffle</p>
								<p class="text-xs text-sand">
									{carRideStore.prefs.shuffle ? 'Random order each loop' : 'Play in saved order'}
								</p>
							</div>
						</div>
						<div class="w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 {carRideStore.prefs.shuffle ? 'bg-brass' : 'bg-parchment/15'}">
							<div class="w-5 h-5 rounded-full bg-obsidian shadow transition-transform {carRideStore.prefs.shuffle ? 'translate-x-5' : 'translate-x-0'}"></div>
						</div>
					</button>

					<div class="w-full flex items-center justify-between p-3.5 rounded-2xl bg-kudam/50 border border-parchment/[0.06]">
						<div class="flex items-center gap-3 min-w-0">
							<div class="w-10 h-10 rounded-xl bg-brass/15 text-brass flex items-center justify-center shrink-0">
								<Repeat class="w-5 h-5" />
							</div>
							<div>
								<p class="text-sm font-semibold text-parchment">Repeat All</p>
								<p class="text-xs text-sand">Always loops your songs</p>
							</div>
						</div>
						<span class="text-[11px] font-semibold text-brass bg-brass/12 border border-brass/25 px-2.5 py-1 rounded-full shrink-0">
							Always on
						</span>
					</div>
				</div>

				<div class="space-y-2.5">
					<p class="px-1 text-[10px] uppercase tracking-[0.18em] font-semibold text-ash">Music Sources</p>

					<button
						type="button"
						onclick={() => carRideStore.toggleIncludeLiked()}
						class="w-full flex items-center justify-between p-3.5 rounded-2xl border transition-all text-left {carRideStore.prefs.includeLiked
							? 'bg-kudam/80 hover:bg-kudam-hover border-parchment/10'
							: 'bg-obsidian/60 border-parchment/[0.06] opacity-60 hover:opacity-80'}"
						role="switch"
						aria-checked={carRideStore.prefs.includeLiked}
					>
						<div class="flex items-center gap-3 min-w-0">
							<div class="w-10 h-10 rounded-xl bg-gradient-to-br from-kumkum to-terracotta flex items-center justify-center shrink-0 shadow-sm">
								<Heart class="w-5 h-5 text-parchment fill-parchment" />
							</div>
							<div class="min-w-0">
								<p class="text-sm font-semibold text-parchment">Liked Songs</p>
								<p class="text-xs text-sand font-mono tabular-nums">
									{carRideStore.likedTracks.length} {carRideStore.likedTracks.length === 1 ? 'song' : 'songs'}
								</p>
							</div>
						</div>
						<div class="w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 {carRideStore.prefs.includeLiked ? 'bg-brass' : 'bg-parchment/15'}">
							<div class="w-5 h-5 rounded-full bg-obsidian shadow transition-transform {carRideStore.prefs.includeLiked ? 'translate-x-5' : 'translate-x-0'}"></div>
						</div>
					</button>
				</div>

				<div class="space-y-2.5">
					<div class="flex items-center justify-between px-1">
						<p class="text-[10px] uppercase tracking-[0.18em] font-semibold text-ash tabular-nums">
							Playlists ({carRideStore.includedPlaylistCount}/{carRideStore.playlists.length})
						</p>
						{#if carRideStore.playlists.length > 0}
							<div class="flex items-center gap-3 text-[11px] font-semibold">
								<button
									type="button"
									onclick={() => carRideStore.selectAllPlaylists()}
									class="text-brass hover:text-brass-bright transition-colors"
								>
									Select all
								</button>
								<button
									type="button"
									onclick={() => carRideStore.excludeAllPlaylists()}
									class="text-sand hover:text-parchment transition-colors"
								>
									Exclude all
								</button>
							</div>
						{/if}
					</div>

					{#if carRideStore.playlists.length === 0}
						<div class="p-4 rounded-2xl bg-kudam/40 border border-parchment/[0.06] text-center text-xs text-ash">
							No playlists yet
						</div>
					{:else}
						<div class="space-y-2">
							{#each carRideStore.playlists as pl (pl.id)}
								{@const included = carRideStore.isPlaylistIncluded(pl.id)}
								<button
									type="button"
									onclick={() => carRideStore.togglePlaylist(pl.id)}
									class="w-full flex items-center justify-between p-3 rounded-2xl border transition-all text-left {included
										? 'bg-kudam/80 hover:bg-kudam-hover border-parchment/10'
										: 'bg-obsidian/60 border-parchment/[0.06] opacity-55 hover:opacity-80'}"
									role="switch"
									aria-checked={included}
								>
									<div class="flex items-center gap-3 min-w-0 pr-3">
										<div class="w-10 h-10 rounded-xl bg-obsidian overflow-hidden flex items-center justify-center shrink-0">
											{#if pl.coverUrl}
												<img src={pl.coverUrl} alt={pl.name} class="w-full h-full object-cover" />
											{:else}
												<VilluLogo variant="mark" class="w-6 h-6 {included ? 'opacity-100' : 'opacity-40'}" />
											{/if}
										</div>
										<div class="min-w-0">
											<p class="text-sm font-semibold text-parchment truncate">{pl.name}</p>
											<p class="text-xs text-sand font-mono tabular-nums">
												{pl.tracks.length} {pl.tracks.length === 1 ? 'song' : 'songs'}
											</p>
										</div>
									</div>
									<div class="w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 {included ? 'bg-brass' : 'bg-parchment/15'}">
										<div class="w-5 h-5 rounded-full bg-obsidian shadow transition-transform {included ? 'translate-x-5' : 'translate-x-0'}"></div>
									</div>
								</button>
							{/each}
						</div>
					{/if}
				</div>
			</div>

			<div class="px-5 py-4 border-t border-parchment/[0.08] bg-obsidian/60 shrink-0 flex items-center justify-between">
				<div class="text-xs text-sand">
					<span class="font-mono tabular-nums font-semibold text-parchment">{activePool.length}</span> unique {activePool.length === 1 ? 'song' : 'songs'} ready
					{#if duplicatesMerged > 0}
						<span class="text-ash ml-1">({duplicatesMerged} merged)</span>
					{/if}
				</div>
				<button
					type="button"
					onclick={() => (isPrefsOpen = false)}
					class="px-4 py-2 rounded-full bg-brass text-obsidian text-xs font-bold hover:bg-brass-bright transition-colors"
				>
					Done
				</button>
			</div>
		</aside>
	{/if}
</div>
