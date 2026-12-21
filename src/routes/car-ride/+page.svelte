<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { carRideStore } from '#lib/stores/car-ride.svelte';
	import { playerStore } from '#lib/stores/player.svelte';
	import { queueStore } from '#lib/stores/queue.svelte';
	import { formatTime } from '#lib/utils';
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
		Disc3,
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

	// Minimal add-to-queue search state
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

<div class="relative h-screen w-screen bg-[#09090b] text-zinc-100 flex flex-col justify-between overflow-hidden select-none">
	<!-- Subtle ambient glow matching PlayerExpanded -->
	<div
		class="absolute -top-48 left-1/2 -translate-x-1/2 w-[32rem] h-[32rem] bg-sky-500/12 rounded-full blur-3xl pointer-events-none"
	></div>
	<div
		class="absolute -bottom-48 right-1/4 w-[28rem] h-[28rem] bg-indigo-500/10 rounded-full blur-3xl pointer-events-none"
	></div>

	<!-- Minimal Top Bar -->
	<header class="relative z-10 flex items-center justify-between px-4 sm:px-8 h-16 sm:h-20 shrink-0">
		<button
			type="button"
			onclick={handleExit}
			class="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/5 text-zinc-300 hover:text-white text-xs sm:text-sm font-semibold transition-all active:scale-95"
			title="Exit Car Mode"
		>
			<ArrowLeft class="w-4 h-4 sm:w-5 sm:h-5" />
			<span>Exit</span>
		</button>

		<div class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-zinc-900/80 border border-white/10 backdrop-blur-md">
			<span class="w-2 h-2 rounded-full {isPlaying ? 'bg-sky-400 animate-pulse' : 'bg-zinc-600'}"></span>
			<Car class="w-4 h-4 text-sky-400" />
			<span class="text-xs sm:text-sm font-semibold tracking-tight text-white">Car Mode</span>
		</div>

		<div class="flex items-center gap-2">
			<button
				type="button"
				onclick={openSearch}
				class="p-2.5 sm:p-3 rounded-full bg-white/5 hover:bg-white/10 border border-white/5 text-zinc-300 hover:text-white transition-all active:scale-95"
				title="Search to add to queue"
				aria-label="Search to add to queue"
			>
				<Search class="w-5 h-5" />
			</button>
			<button
				type="button"
				onclick={openPrefs}
				class="p-2.5 sm:p-3 rounded-full bg-white/5 hover:bg-white/10 border border-white/5 text-zinc-300 hover:text-white transition-all active:scale-95"
				title="Car Mode Preferences"
				aria-label="Car Mode Preferences"
			>
				<SlidersHorizontal class="w-5 h-5" />
			</button>
		</div>
	</header>

	<!-- Subtle Floating Toast (Added to Queue / Auto-skipped) -->
	{#if activeBanner}
		<div class="absolute top-20 left-1/2 -translate-x-1/2 z-30 max-w-[90vw] pointer-events-none">
			<div class="px-4 py-2 rounded-full bg-zinc-900/95 border border-white/10 backdrop-blur-xl shadow-2xl text-xs sm:text-sm font-medium text-zinc-100 truncate">
				{activeBanner}
			</div>
		</div>
	{/if}

	<!-- Main Minimal Stage -->
	<div class="relative z-10 flex-1 flex flex-col items-center justify-center px-6 sm:px-10 gap-6 sm:gap-8 min-h-0">
		{#if !carRideStore.hasLoaded && carRideStore.isLoading && !currentTrack}
			<div class="flex flex-col items-center gap-4 text-zinc-400">
				<Loader2 class="w-10 h-10 animate-spin text-sky-400" />
				<p class="text-sm font-medium tracking-wide">Starting your drive...</p>
			</div>
		{:else if !currentTrack}
			<div class="flex flex-col items-center text-center max-w-sm gap-5">
				<div class="w-24 h-24 rounded-3xl bg-zinc-900/80 border border-white/10 flex items-center justify-center shadow-2xl">
					<Music class="w-10 h-10 text-zinc-600" />
				</div>
				<div class="space-y-1.5">
					<h1 class="text-xl sm:text-2xl font-bold text-white">No songs selected</h1>
					<p class="text-sm text-zinc-400">
						Choose Liked Songs or playlists in Preferences, or search to add songs to your queue.
					</p>
				</div>
				<div class="flex items-center gap-3 pt-1">
					<button
						type="button"
						onclick={openPrefs}
						class="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-sky-500 hover:bg-sky-400 text-white font-semibold text-sm transition-all active:scale-95 shadow-lg shadow-sky-500/20"
					>
						<SlidersHorizontal class="w-4 h-4" />
						Preferences
					</button>
					<button
						type="button"
						onclick={openSearch}
						class="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-white/10 hover:bg-white/15 text-white font-semibold text-sm transition-all active:scale-95"
					>
						<Search class="w-4 h-4" />
						Search
					</button>
				</div>
			</div>
		{:else}
			<!-- Large Artwork -->
			<div class="relative w-56 h-56 sm:w-72 sm:h-72 md:w-80 md:h-80 rounded-3xl overflow-hidden shadow-2xl shadow-black/80 ring-1 ring-white/10 bg-zinc-900 shrink-0">
				<img
					src={currentTrack.thumbnail}
					alt={currentTrack.title}
					class="w-full h-full object-cover transition-transform duration-700 {isPlaying ? 'scale-[1.03]' : 'scale-100'}"
				/>
				<div class="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent"></div>
			</div>

			<!-- Track Title / Artist / Source -->
			<div class="w-full max-w-xl text-center space-y-1.5 min-w-0">
				<p class="text-xs uppercase tracking-widest text-sky-400/90 font-semibold truncate">
					{sourceLabel}
				</p>
				<h1 class="text-2xl sm:text-3xl font-extrabold text-white tracking-tight line-clamp-2 leading-tight">
					{currentTrack.title}
				</h1>
				<p class="text-sm sm:text-base text-zinc-400 truncate">
					{currentTrack.artist}
				</p>
			</div>

			<!-- Minimal Scrubber -->
			<div class="w-full max-w-xl space-y-2">
				<div class="relative w-full group py-2 cursor-pointer">
					<div class="w-full h-1.5 bg-white/10 group-hover:h-2 rounded-full overflow-hidden transition-[height]">
						<div
							class="h-full bg-sky-400 group-hover:bg-sky-300 rounded-full"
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
				<div class="flex justify-between text-xs font-mono text-zinc-500">
					<span>{formatTime(playerStore.position)}</span>
					<span>{formatTime(playerStore.duration)}</span>
				</div>
			</div>

			<!-- Autoplay Blocked Tap-to-Start Callout -->
			{#if playerStore.autoplayBlocked && !isPlaying}
				<button
					type="button"
					onclick={handleTapToStart}
					class="inline-flex items-center gap-2.5 px-6 py-3 rounded-full bg-sky-500 hover:bg-sky-400 text-white text-sm font-bold shadow-xl shadow-sky-500/25 transition-all active:scale-95"
				>
					<Play class="w-4 h-4 fill-white translate-x-0.5" />
					Tap to Start
				</button>
			{/if}
		{/if}
	</div>

	<!-- Oversized Minimal Transport Controls -->
	<footer class="relative z-10 shrink-0 px-6 pb-8 pt-4 sm:pb-12">
		{#if currentTrack}
			<div class="max-w-md mx-auto flex items-center justify-center gap-8 sm:gap-10">
				<button
					type="button"
					onclick={() => playerStore.skipPrevious()}
					class="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-white/5 hover:bg-white/10 border border-white/5 text-zinc-200 hover:text-white flex items-center justify-center transition-all active:scale-95"
					title="Previous"
					aria-label="Previous track"
				>
					<SkipBack class="w-8 h-8 sm:w-9 sm:h-9 fill-current" />
				</button>

				<button
					type="button"
					onclick={() => playerStore.togglePlay()}
					class="w-22 h-22 sm:w-24 sm:h-24 rounded-full bg-white hover:bg-zinc-200 text-black shadow-2xl shadow-black/60 flex items-center justify-center transition-all hover:scale-105 active:scale-95"
					title={isPlaying ? 'Pause' : 'Play'}
					aria-label={isPlaying ? 'Pause' : 'Play'}
				>
					{#if isLoading}
						<Loader2 class="w-9 h-9 sm:w-10 sm:h-10 animate-spin text-black" />
					{:else if isPlaying}
						<Pause class="w-9 h-9 sm:w-10 sm:h-10 fill-black" />
					{:else}
						<Play class="w-9 h-9 sm:w-10 sm:h-10 fill-black translate-x-0.5" />
					{/if}
				</button>

				<button
					type="button"
					onclick={() => playerStore.skipNext()}
					class="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-white/5 hover:bg-white/10 border border-white/5 text-zinc-200 hover:text-white flex items-center justify-center transition-all active:scale-95"
					title="Next"
					aria-label="Next track"
				>
					<SkipForward class="w-8 h-8 sm:w-9 sm:h-9 fill-current" />
				</button>
			</div>

			<div class="mt-5 flex items-center justify-center gap-3 text-[11px] font-mono text-zinc-500">
				<span class="inline-flex items-center gap-1">
					<Repeat class="w-3 h-3 text-sky-400" />
					Repeat All
				</span>
				<span>•</span>
				<span>{queueStore.tracks.length} {queueStore.tracks.length === 1 ? 'song' : 'songs'}</span>
				{#if carRideStore.prefs.shuffle}
					<span>•</span>
					<span class="inline-flex items-center gap-1 text-sky-400">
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
			class="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs"
			aria-label="Close panel"
			onclick={() => {
				isSearchOpen = false;
				isPrefsOpen = false;
			}}
		></button>
	{/if}

	<!-- Search Drawer (Tap result -> Add to Queue) -->
	{#if isSearchOpen}
		<aside
			aria-label="Add song to queue"
			class="fixed inset-y-0 right-0 z-50 w-full sm:w-[420px] bg-zinc-950/95 backdrop-blur-2xl border-l border-white/10 shadow-2xl flex flex-col animate-in slide-in-from-right duration-200"
		>
			<div class="flex items-center justify-between px-5 py-4 border-b border-white/10 shrink-0">
				<div>
					<h2 class="text-base font-bold text-white flex items-center gap-2">
						<Search class="w-4 h-4 text-sky-400" />
						Add to Queue
					</h2>
					<p class="text-xs text-zinc-500 mt-0.5">Tap any song to queue it</p>
				</div>
				<button
					type="button"
					onclick={() => (isSearchOpen = false)}
					class="p-2 rounded-lg hover:bg-white/10 text-zinc-400 hover:text-white transition-colors"
					aria-label="Close search"
				>
					<X class="w-5 h-5" />
				</button>
			</div>

			<form onsubmit={handleSearchSubmit} class="p-4 border-b border-white/5 shrink-0">
				<div class="relative flex items-center gap-2">
					<div class="relative flex-1">
						<Search class="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
						<input
							bind:this={searchInputEl}
							type="search"
							bind:value={searchQuery}
							placeholder="Search songs or artists..."
							class="w-full bg-zinc-900/90 border border-white/10 rounded-full pl-10 pr-4 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 transition-all"
						/>
					</div>
					<button
						type="submit"
						class="px-4 py-2.5 rounded-full bg-sky-500 hover:bg-sky-400 text-white text-xs font-bold transition-colors shrink-0 disabled:opacity-50"
						disabled={isSearching || !searchQuery.trim()}
					>
						Go
					</button>
				</div>
			</form>

			<div class="flex-1 overflow-y-auto p-3 space-y-1.5">
				{#if isSearching}
					<div class="h-48 flex flex-col items-center justify-center gap-2 text-zinc-500">
						<Loader2 class="w-6 h-6 animate-spin text-sky-400" />
						<span class="text-xs">Searching...</span>
					</div>
				{:else if searchError}
					<div class="h-48 flex flex-col items-center justify-center text-center text-zinc-400 px-6">
						<p class="text-sm">{searchError}</p>
					</div>
				{:else if searchResults.length === 0}
					<div class="h-48 flex flex-col items-center justify-center text-center text-zinc-500 px-6">
						<Search class="w-8 h-8 mb-2 stroke-1 text-zinc-600" />
						<p class="text-sm font-medium">Search for a track</p>
						<p class="text-xs text-zinc-600 mt-1">Results will be added straight to your queue</p>
					</div>
				{:else}
					{#each searchResults as track (track.videoId)}
						{@const justAdded = recentlyAddedIds.has(track.videoId)}
						<button
							type="button"
							onclick={() => handleAddResult(track)}
							class="w-full flex items-center gap-3 p-2.5 rounded-2xl hover:bg-white/[0.06] active:bg-white/[0.1] transition-all text-left group"
						>
							<div class="w-12 h-12 rounded-xl overflow-hidden shrink-0 bg-zinc-800 shadow-md">
								<img src={track.thumbnail} alt={track.title} class="w-full h-full object-cover" loading="lazy" />
							</div>
							<div class="flex-1 min-w-0">
								<p class="text-sm font-semibold text-zinc-100 group-hover:text-white truncate">
									{track.title}
								</p>
								<p class="text-xs text-zinc-400 truncate mt-0.5">
									{track.artist}
								</p>
							</div>
							<div
								class="w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-colors {justAdded ? 'bg-emerald-500/20 text-emerald-400' : 'bg-white/5 group-hover:bg-sky-500/20 text-zinc-400 group-hover:text-sky-400'}"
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

	<!-- Preferences Drawer (Everything stored locally) -->
	{#if isPrefsOpen}
		<aside
			aria-label="Car Mode Preferences"
			class="fixed inset-y-0 right-0 z-50 w-full sm:w-[420px] bg-zinc-950/95 backdrop-blur-2xl border-l border-white/10 shadow-2xl flex flex-col animate-in slide-in-from-right duration-200"
		>
			<div class="flex items-center justify-between px-5 py-4 border-b border-white/10 shrink-0">
				<div>
					<h2 class="text-base font-bold text-white flex items-center gap-2">
						<SlidersHorizontal class="w-4 h-4 text-sky-400" />
						Preferences
					</h2>
					<p class="text-xs text-zinc-500 mt-0.5">Saved locally on this device</p>
				</div>
				<button
					type="button"
					onclick={() => (isPrefsOpen = false)}
					class="p-2 rounded-lg hover:bg-white/10 text-zinc-400 hover:text-white transition-colors"
					aria-label="Close preferences"
				>
					<X class="w-5 h-5" />
				</button>
			</div>

			<div class="flex-1 overflow-y-auto p-4 space-y-6">
				<!-- Playback Section -->
				<div class="space-y-2.5">
					<p class="px-1 text-[11px] uppercase tracking-wider font-semibold text-zinc-500">
						Playback
					</p>

					<!-- Shuffle Toggle (Off by default) -->
					<button
						type="button"
						onclick={() => carRideStore.toggleShuffle()}
						class="w-full flex items-center justify-between p-3.5 rounded-2xl bg-zinc-900/70 hover:bg-zinc-800/80 border border-white/5 transition-colors text-left"
						role="switch"
						aria-checked={carRideStore.prefs.shuffle}
					>
						<div class="flex items-center gap-3 min-w-0">
							<div class="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 {carRideStore.prefs.shuffle ? 'bg-sky-500/20 text-sky-400' : 'bg-white/5 text-zinc-400'}">
								<Shuffle class="w-5 h-5" />
							</div>
							<div>
								<p class="text-sm font-semibold text-white">Shuffle</p>
								<p class="text-xs text-zinc-500">
									{carRideStore.prefs.shuffle ? 'Random order each loop' : 'Play in saved order'}
								</p>
							</div>
						</div>
						<div class="w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 {carRideStore.prefs.shuffle ? 'bg-sky-500' : 'bg-zinc-700'}">
							<div class="w-5 h-5 rounded-full bg-white shadow transition-transform {carRideStore.prefs.shuffle ? 'translate-x-5' : 'translate-x-0'}"></div>
						</div>
					</button>

					<!-- Repeat All Indicator -->
					<div class="w-full flex items-center justify-between p-3.5 rounded-2xl bg-zinc-900/40 border border-white/5">
						<div class="flex items-center gap-3 min-w-0">
							<div class="w-10 h-10 rounded-xl bg-sky-500/15 text-sky-400 flex items-center justify-center shrink-0">
								<Repeat class="w-5 h-5" />
							</div>
							<div>
								<p class="text-sm font-semibold text-white">Repeat All</p>
								<p class="text-xs text-zinc-500">Always loops your songs</p>
							</div>
						</div>
						<span class="text-[11px] font-semibold text-sky-400 bg-sky-500/10 border border-sky-500/20 px-2.5 py-1 rounded-full shrink-0">
							Always on
						</span>
					</div>
				</div>

				<!-- Sources Section (Liked & Playlists only) -->
				<div class="space-y-2.5">
					<p class="px-1 text-[11px] uppercase tracking-wider font-semibold text-zinc-500">
						Music Sources
					</p>

					<!-- Liked Songs Toggle -->
					<button
						type="button"
						onclick={() => carRideStore.toggleIncludeLiked()}
						class="w-full flex items-center justify-between p-3.5 rounded-2xl border transition-all text-left {carRideStore.prefs.includeLiked ? 'bg-zinc-900/70 hover:bg-zinc-800/80 border-white/10' : 'bg-zinc-950/60 border-white/5 opacity-60 hover:opacity-80'}"
						role="switch"
						aria-checked={carRideStore.prefs.includeLiked}
					>
						<div class="flex items-center gap-3 min-w-0">
							<div class="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-500 to-pink-600 flex items-center justify-center shrink-0 shadow-sm">
								<Heart class="w-5 h-5 text-white fill-white" />
							</div>
							<div class="min-w-0">
								<p class="text-sm font-semibold text-white">Liked Songs</p>
								<p class="text-xs text-zinc-500 font-mono">
									{carRideStore.likedTracks.length} {carRideStore.likedTracks.length === 1 ? 'song' : 'songs'}
								</p>
							</div>
						</div>
						<div class="w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 {carRideStore.prefs.includeLiked ? 'bg-sky-500' : 'bg-zinc-700'}">
							<div class="w-5 h-5 rounded-full bg-white shadow transition-transform {carRideStore.prefs.includeLiked ? 'translate-x-5' : 'translate-x-0'}"></div>
						</div>
					</button>
				</div>

				<!-- Playlists Section -->
				<div class="space-y-2.5">
					<div class="flex items-center justify-between px-1">
						<p class="text-[11px] uppercase tracking-wider font-semibold text-zinc-500">
							Playlists ({carRideStore.includedPlaylistCount}/{carRideStore.playlists.length})
						</p>
						{#if carRideStore.playlists.length > 0}
							<div class="flex items-center gap-3 text-[11px] font-semibold">
								<button
									type="button"
									onclick={() => carRideStore.selectAllPlaylists()}
									class="text-sky-400 hover:text-sky-300 transition-colors"
								>
									Select all
								</button>
								<button
									type="button"
									onclick={() => carRideStore.excludeAllPlaylists()}
									class="text-zinc-400 hover:text-zinc-200 transition-colors"
								>
									Exclude all
								</button>
							</div>
						{/if}
					</div>

					{#if carRideStore.playlists.length === 0}
						<div class="p-4 rounded-2xl bg-zinc-900/40 border border-white/5 text-center text-xs text-zinc-500">
							No playlists yet
						</div>
					{:else}
						<div class="space-y-2">
							{#each carRideStore.playlists as pl (pl.id)}
								{@const included = carRideStore.isPlaylistIncluded(pl.id)}
								<button
									type="button"
									onclick={() => carRideStore.togglePlaylist(pl.id)}
									class="w-full flex items-center justify-between p-3 rounded-2xl border transition-all text-left {included ? 'bg-zinc-900/70 hover:bg-zinc-800/80 border-white/10' : 'bg-zinc-950/60 border-white/5 opacity-55 hover:opacity-80'}"
									role="switch"
									aria-checked={included}
								>
									<div class="flex items-center gap-3 min-w-0 pr-3">
										<div class="w-10 h-10 rounded-xl bg-zinc-800 overflow-hidden flex items-center justify-center shrink-0">
											{#if pl.coverUrl}
												<img src={pl.coverUrl} alt={pl.name} class="w-full h-full object-cover" />
											{:else}
												<Disc3 class="w-5 h-5 {included ? 'text-sky-400' : 'text-zinc-600'}" />
											{/if}
										</div>
										<div class="min-w-0">
											<p class="text-sm font-semibold text-white truncate">{pl.name}</p>
											<p class="text-xs text-zinc-500 font-mono">
												{pl.tracks.length} {pl.tracks.length === 1 ? 'song' : 'songs'}
											</p>
										</div>
									</div>
									<div class="w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 {included ? 'bg-sky-500' : 'bg-zinc-700'}">
										<div class="w-5 h-5 rounded-full bg-white shadow transition-transform {included ? 'translate-x-5' : 'translate-x-0'}"></div>
									</div>
								</button>
							{/each}
						</div>
					{/if}
				</div>
			</div>

			<!-- Preferences Footer -->
			<div class="px-5 py-4 border-t border-white/10 bg-zinc-950/80 shrink-0 flex items-center justify-between">
				<div class="text-xs text-zinc-400">
					<span class="font-mono font-semibold text-white">{activePool.length}</span> unique {activePool.length === 1 ? 'song' : 'songs'} ready
					{#if duplicatesMerged > 0}
						<span class="text-zinc-600 ml-1">({duplicatesMerged} dupes merged)</span>
					{/if}
				</div>
				<button
					type="button"
					onclick={() => (isPrefsOpen = false)}
					class="px-4 py-1.5 rounded-full bg-white/10 hover:bg-white/15 text-white text-xs font-semibold transition-colors"
				>
					Done
				</button>
			</div>
		</aside>
	{/if}
</div>
