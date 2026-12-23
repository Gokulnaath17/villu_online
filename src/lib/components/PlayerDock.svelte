<script lang="ts">
	import { playerStore } from '#lib/stores/player.svelte';
	import { queueStore } from '#lib/stores/queue.svelte';
	import { libraryStore } from '#lib/stores/library.svelte';
	import { formatTime } from '#lib/utils';
	import SleepTimerMenu from '#lib/components/SleepTimerMenu.svelte';
	import {
		Play,
		Pause,
		SkipBack,
		SkipForward,
		Shuffle,
		Repeat,
		Repeat1,
		Volume2,
		VolumeX,
		ListMusic,
		Maximize2,
		Heart,
		Loader2
	} from '@lucide/svelte';

	let isDraggingScrubber = $state(false);
	let scrubPercent = $state(0);

	let currentTrack = $derived(playerStore.currentTrack);
	let isPlaying = $derived(playerStore.isPlaying);
	let isLoading = $derived(playerStore.isLoading);
	let isLiked = $derived(currentTrack ? libraryStore.isLiked(currentTrack.videoId) : false);

	let progressPercent = $derived(
		isDraggingScrubber
			? scrubPercent
			: playerStore.duration > 0
				? (playerStore.position / playerStore.duration) * 100
				: 0
	);

	function handleScrubberInput(e: Event) {
		const target = e.target as HTMLInputElement;
		scrubPercent = parseFloat(target.value);
	}

	function handleScrubberChange(e: Event) {
		const target = e.target as HTMLInputElement;
		const pct = parseFloat(target.value);
		const targetTime = (pct / 100) * playerStore.duration;
		playerStore.seek(targetTime);
		isDraggingScrubber = false;
	}

	function handleVolumeChange(e: Event) {
		const target = e.target as HTMLInputElement;
		playerStore.setVolume(parseFloat(target.value));
	}
</script>

{#if currentTrack}
	<aside
		aria-label="Audio Player"
		class="fixed left-0 right-0 md:left-64 lg:left-[272px] bottom-[calc(64px+env(safe-area-inset-bottom))] md:bottom-0 z-30 glass-dock select-none shadow-[0_-12px_40px_rgba(0,0,0,0.55)]"
	>
		<!-- Flush Full-Width Bow-String Progress Scrubber -->
		<div class="relative w-full h-[3px] group cursor-pointer bg-parchment/[0.08]">
			<div
				class="h-full bow-progress relative transition-[width] duration-100"
				style="width: {Math.max(0, Math.min(100, progressPercent))}%"
			>
				<span
					class="hidden md:block absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 w-3 h-3 rounded-full bg-brass-bright shadow-[0_0_10px_rgba(243,195,101,0.75)] opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"
				></span>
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
				class="absolute -top-3 inset-x-0 w-full h-7 opacity-0 cursor-pointer z-10"
				aria-label="Seek progress"
				title="Seek progress"
			/>
		</div>

		<!-- ANDROID MOBILE COMPACT MINI-PLAYER (< md) -->
		<div class="md:hidden h-[64px] px-3 flex items-center gap-2.5">
			<button
				type="button"
				class="flex items-center gap-3 flex-1 min-w-0 text-left h-full py-2"
				onclick={() => playerStore.toggleExpand()}
				aria-label="Expand player"
			>
				<div class="w-11 h-11 rounded-xl overflow-hidden shrink-0 bg-kudam ring-1 ring-parchment/10 shadow-md">
					<img
						src={currentTrack.thumbnail}
						alt={currentTrack.title}
						class="w-full h-full object-cover"
					/>
				</div>
				<div class="min-w-0 flex-1">
					<p class="text-[13px] font-semibold text-parchment truncate leading-tight">
						{currentTrack.title}
					</p>
					<p class="text-[11px] text-sand truncate mt-0.5 leading-tight">
						{currentTrack.artist}
					</p>
				</div>
			</button>

			<div class="flex items-center gap-0.5 shrink-0">
				<button
					type="button"
					class="w-10 h-10 rounded-full flex items-center justify-center transition-colors active:bg-parchment/10 {isLiked ? 'text-kumkum' : 'text-sand'}"
					onclick={() => libraryStore.toggleLike(currentTrack)}
					aria-label={isLiked ? 'Unlike track' : 'Like track'}
				>
					<Heart class="w-4.5 h-4.5 {isLiked ? 'fill-kumkum' : ''}" />
				</button>

				<button
					type="button"
					class="w-10 h-10 rounded-full bg-brass text-obsidian flex items-center justify-center shadow-md shadow-brass/25 active:scale-95 transition-transform"
					onclick={() => playerStore.togglePlay()}
					aria-label={isPlaying ? 'Pause' : 'Play'}
				>
					{#if isLoading}
						<Loader2 class="w-4.5 h-4.5 animate-spin" />
					{:else if isPlaying}
						<Pause class="w-4.5 h-4.5 fill-obsidian" />
					{:else}
						<Play class="w-4.5 h-4.5 fill-obsidian translate-x-[1px]" />
					{/if}
				</button>

				<button
					type="button"
					class="w-10 h-10 rounded-full flex items-center justify-center text-parchment/90 active:bg-parchment/10 transition-colors"
					onclick={() => playerStore.skipNext()}
					aria-label="Next track"
				>
					<SkipForward class="w-4.5 h-4.5 fill-current" />
				</button>
			</div>
		</div>

		<!-- PC DESKTOP BALANCED 3-COLUMN DOCK (>= md) -->
		<div class="hidden md:grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-6 h-[82px] px-5 lg:px-8">
			<!-- Left Column: Track Details -->
			<div class="flex items-center gap-3.5 min-w-0">
				<button
					type="button"
					class="relative w-13 h-13 rounded-xl overflow-hidden shrink-0 group shadow-lg bg-kudam ring-1 ring-parchment/10"
					onclick={() => playerStore.toggleExpand()}
					title="Expand player"
				>
					<img
						src={currentTrack.thumbnail}
						alt={currentTrack.title}
						class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
					/>
					<div
						class="absolute inset-0 bg-obsidian/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity"
					>
						<Maximize2 class="w-4 h-4 text-parchment" />
					</div>
				</button>

				<div class="min-w-0 flex-1">
					<button
						type="button"
						class="text-sm font-semibold text-parchment truncate hover:text-brass transition-colors cursor-pointer text-left block max-w-full leading-snug"
						onclick={() => playerStore.toggleExpand()}
						title={currentTrack.title}
					>
						{currentTrack.title}
					</button>
					<p class="text-xs text-sand truncate mt-0.5" title={currentTrack.artist}>
						{currentTrack.artist}
					</p>
				</div>

				<button
					type="button"
					class="p-2 rounded-full hover:bg-parchment/[0.08] transition-colors shrink-0 {isLiked ? 'text-kumkum' : 'text-sand hover:text-parchment'}"
					onclick={() => libraryStore.toggleLike(currentTrack)}
					title={isLiked ? 'Unlike' : 'Like'}
					aria-label={isLiked ? 'Unlike track' : 'Like track'}
				>
					<Heart class="w-4.5 h-4.5 {isLiked ? 'fill-kumkum' : ''}" />
				</button>
			</div>

			<!-- Center Column: Transport Controls (True Dead-Center) -->
			<div class="flex flex-col items-center gap-1 shrink-0">
				<div class="flex items-center gap-3 lg:gap-4">
					<button
						type="button"
						class="p-1.5 rounded-full hover:bg-parchment/[0.08] transition-colors {queueStore.isShuffle ? 'text-brass' : 'text-sand hover:text-parchment'}"
						onclick={() => queueStore.toggleShuffle()}
						title="Shuffle"
						aria-label="Toggle shuffle"
					>
						<Shuffle class="w-4 h-4" />
					</button>

					<button
						type="button"
						class="p-1.5 rounded-full hover:bg-parchment/[0.08] text-parchment/90 hover:text-parchment transition-colors"
						onclick={() => playerStore.skipPrevious()}
						title="Previous"
						aria-label="Previous track"
					>
						<SkipBack class="w-5 h-5 fill-current" />
					</button>

					<button
						type="button"
						class="w-11 h-11 rounded-full bg-brass hover:bg-brass-bright text-obsidian shadow-lg shadow-brass/25 hover:scale-105 active:scale-95 transition-all duration-150 flex items-center justify-center"
						onclick={() => playerStore.togglePlay()}
						title={isPlaying ? 'Pause' : 'Play'}
						aria-label={isPlaying ? 'Pause' : 'Play'}
					>
						{#if isLoading}
							<Loader2 class="w-5 h-5 animate-spin text-obsidian" />
						{:else if isPlaying}
							<Pause class="w-5 h-5 fill-obsidian" />
						{:else}
							<Play class="w-5 h-5 fill-obsidian translate-x-[1px]" />
						{/if}
					</button>

					<button
						type="button"
						class="p-1.5 rounded-full hover:bg-parchment/[0.08] text-parchment/90 hover:text-parchment transition-colors"
						onclick={() => playerStore.skipNext()}
						title="Next"
						aria-label="Next track"
					>
						<SkipForward class="w-5 h-5 fill-current" />
					</button>

					<button
						type="button"
						class="p-1.5 rounded-full hover:bg-parchment/[0.08] transition-colors {queueStore.loopMode !== 'off' ? 'text-brass' : 'text-sand hover:text-parchment'}"
						onclick={() => queueStore.cycleLoopMode()}
						title={`Repeat: ${queueStore.loopMode}`}
						aria-label={`Repeat: ${queueStore.loopMode}`}
					>
						{#if queueStore.loopMode === 'one'}
							<Repeat1 class="w-4 h-4" />
						{:else}
							<Repeat class="w-4 h-4" />
						{/if}
					</button>
				</div>

				<div class="flex items-center gap-1.5 text-[11px] font-mono tabular-nums text-sand tracking-tight">
					<span>{formatTime(playerStore.position)}</span>
					<span class="text-ash">/</span>
					<span>{formatTime(playerStore.duration)}</span>
				</div>
			</div>

			<!-- Right Column: Secondary Tools & Volume -->
			<div class="flex items-center justify-end gap-1.5 lg:gap-2.5 min-w-0">
				<SleepTimerMenu variant="dock" direction="up" />

				<button
					type="button"
					class="p-2 rounded-full hover:bg-parchment/[0.08] transition-colors relative {playerStore.isQueueOpen ? 'text-brass' : 'text-sand hover:text-parchment'}"
					onclick={() => playerStore.toggleQueue()}
					title="Queue"
					aria-label="Open queue"
				>
					<ListMusic class="w-5 h-5" />
					{#if queueStore.tracks.length > 0}
						<span class="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-brass"></span>
					{/if}
				</button>

				<div class="hidden lg:flex items-center gap-2 pl-1">
					<button
						type="button"
						class="p-1.5 rounded-full hover:bg-parchment/[0.08] text-sand hover:text-parchment transition-colors"
						onclick={() => playerStore.toggleMute()}
						title={playerStore.isMuted ? 'Unmute' : 'Mute'}
						aria-label={playerStore.isMuted ? 'Unmute' : 'Mute'}
					>
						{#if playerStore.isMuted || playerStore.volume === 0}
							<VolumeX class="w-4 h-4" />
						{:else}
							<Volume2 class="w-4 h-4" />
						{/if}
					</button>
					<input
						type="range"
						min="0"
						max="1"
						step="0.01"
						value={playerStore.isMuted ? 0 : playerStore.volume}
						oninput={handleVolumeChange}
						class="w-24 brass-slider"
						aria-label="Volume"
						title="Volume"
					/>
				</div>

				<button
					type="button"
					class="p-2 rounded-full hover:bg-parchment/[0.08] text-sand hover:text-parchment transition-colors"
					onclick={() => playerStore.toggleExpand()}
					title="Expand player"
					aria-label="Expand player"
				>
					<Maximize2 class="w-4 h-4" />
				</button>
			</div>
		</div>
	</aside>
{/if}
