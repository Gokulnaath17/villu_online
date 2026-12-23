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
		ChevronDown,
		Heart,
		Volume2,
		VolumeX,
		ListMusic,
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

{#if playerStore.isExpanded && currentTrack}
	<div
		class="fixed inset-0 z-50 h-dvh flex flex-col justify-between bg-obsidian/98 backdrop-blur-2xl pt-safe pb-safe px-5 sm:px-10 overflow-y-auto animate-in fade-in zoom-in-95 duration-200"
	>
		<!-- Warm Villupaatukaran Stage Glows -->
		<div
			class="pointer-events-none fixed -top-32 left-1/2 -translate-x-1/2 w-[30rem] h-[30rem] rounded-full bg-brass/[0.11] blur-3xl"
		></div>
		<div
			class="pointer-events-none fixed bottom-0 right-0 w-[26rem] h-[26rem] rounded-full bg-kumkum/[0.08] blur-3xl"
		></div>

		<!-- Top Header -->
		<div class="relative z-10 w-full max-w-2xl mx-auto pt-4 sm:pt-7 pb-2 flex items-center justify-between gap-3">
			<button
				type="button"
				class="w-11 h-11 rounded-full bg-parchment/[0.06] hover:bg-parchment/[0.12] border border-parchment/[0.08] text-parchment flex items-center justify-center transition-colors shrink-0"
				onclick={() => playerStore.setExpanded(false)}
				title="Collapse"
				aria-label="Collapse player"
			>
				<ChevronDown class="w-5 h-5" />
			</button>

			<div class="text-center min-w-0">
				<div class="md:hidden w-9 h-1 rounded-full bg-parchment/20 mx-auto mb-2"></div>
				<p class="text-[10px] uppercase tracking-[0.2em] text-brass/80 font-semibold">Now Playing</p>
				<p class="text-xs sm:text-sm font-medium text-sand truncate max-w-[200px] sm:max-w-xs">
					{currentTrack.album || 'Villu Soundstage'}
				</p>
			</div>

			<div class="flex items-center gap-1.5 shrink-0">
				<SleepTimerMenu variant="expanded" direction="down" />
				<button
					type="button"
					class="w-11 h-11 rounded-full bg-parchment/[0.06] hover:bg-parchment/[0.12] border border-parchment/[0.08] flex items-center justify-center transition-colors {playerStore.isQueueOpen ? 'text-brass border-brass/30' : 'text-parchment'}"
					onclick={() => playerStore.toggleQueue()}
					title="Queue"
					aria-label="Open queue"
				>
					<ListMusic class="w-5 h-5" />
				</button>
			</div>
		</div>

		<!-- Center Stage: Responsive Album Artwork -->
		<div class="relative z-10 my-auto py-4 sm:py-6 flex flex-col items-center justify-center">
			<div
				class="relative w-[min(74vw,360px)] max-h-[42dvh] aspect-square rounded-3xl overflow-hidden shadow-[0_28px_70px_rgba(0,0,0,0.75)] ring-1 ring-brass/20 bg-kudam"
			>
				<img
					src={currentTrack.thumbnail}
					alt={currentTrack.title}
					class="w-full h-full object-cover transition-transform duration-700 {isPlaying ? 'scale-[1.04]' : 'scale-100'}"
				/>
				<div class="absolute inset-0 bg-gradient-to-t from-obsidian/40 via-transparent to-transparent"></div>
			</div>
		</div>

		<!-- Bottom Controls -->
		<div class="relative z-10 w-full max-w-2xl mx-auto pb-6 sm:pb-10 space-y-5 sm:space-y-6">
			<!-- Title, Artist & Like -->
			<div class="flex items-center justify-between gap-4">
				<div class="min-w-0">
					<h2 class="font-display text-2xl sm:text-3xl font-semibold text-parchment line-clamp-2 leading-tight">
						{currentTrack.title}
					</h2>
					<p class="text-sm sm:text-base text-sand truncate mt-1">
						{currentTrack.artist}
					</p>
				</div>
				<button
					type="button"
					class="w-12 h-12 rounded-full bg-parchment/[0.05] hover:bg-parchment/[0.1] flex items-center justify-center transition-colors shrink-0 {isLiked ? 'text-kumkum' : 'text-sand hover:text-parchment'}"
					onclick={() => libraryStore.toggleLike(currentTrack)}
					aria-label={isLiked ? 'Unlike track' : 'Like track'}
				>
					<Heart class="w-6 h-6 {isLiked ? 'fill-kumkum' : ''}" />
				</button>
			</div>

			<!-- Large Bow-String Scrubber -->
			<div class="space-y-1.5">
				<div class="relative w-full group py-2.5 cursor-pointer">
					<div class="w-full h-1.5 group-hover:h-2 bg-parchment/[0.12] rounded-full overflow-hidden transition-[height]">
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

			<!-- Transport Controls -->
			<div class="flex items-center justify-between pt-1">
				<button
					type="button"
					class="w-11 h-11 rounded-full flex items-center justify-center transition-colors {queueStore.isShuffle ? 'text-brass bg-brass/10' : 'text-sand hover:text-parchment hover:bg-parchment/[0.06]'}"
					onclick={() => queueStore.toggleShuffle()}
					aria-label="Toggle shuffle"
				>
					<Shuffle class="w-5 h-5" />
				</button>

				<button
					type="button"
					class="w-13 h-13 rounded-full text-parchment hover:bg-parchment/[0.08] flex items-center justify-center transition-colors active:scale-95"
					onclick={() => playerStore.skipPrevious()}
					aria-label="Previous track"
				>
					<SkipBack class="w-7 h-7 fill-current" />
				</button>

				<button
					type="button"
					class="w-[72px] h-[72px] rounded-full bg-brass hover:bg-brass-bright text-obsidian shadow-2xl shadow-brass/25 hover:scale-105 active:scale-95 transition-all flex items-center justify-center"
					onclick={() => playerStore.togglePlay()}
					aria-label={isPlaying ? 'Pause' : 'Play'}
				>
					{#if isLoading}
						<Loader2 class="w-8 h-8 animate-spin text-obsidian" />
					{:else if isPlaying}
						<Pause class="w-8 h-8 fill-obsidian" />
					{:else}
						<Play class="w-8 h-8 fill-obsidian translate-x-[2px]" />
					{/if}
				</button>

				<button
					type="button"
					class="w-13 h-13 rounded-full text-parchment hover:bg-parchment/[0.08] flex items-center justify-center transition-colors active:scale-95"
					onclick={() => playerStore.skipNext()}
					aria-label="Next track"
				>
					<SkipForward class="w-7 h-7 fill-current" />
				</button>

				<button
					type="button"
					class="w-11 h-11 rounded-full flex items-center justify-center transition-colors {queueStore.loopMode !== 'off' ? 'text-brass bg-brass/10' : 'text-sand hover:text-parchment hover:bg-parchment/[0.06]'}"
					onclick={() => queueStore.cycleLoopMode()}
					aria-label={`Repeat: ${queueStore.loopMode}`}
				>
					{#if queueStore.loopMode === 'one'}
						<Repeat1 class="w-5 h-5" />
					{:else}
						<Repeat class="w-5 h-5" />
					{/if}
				</button>
			</div>

			<!-- Desktop Volume Control (previously imported, now wired up) -->
			<div class="hidden md:flex items-center justify-center gap-3 pt-1">
				<button
					type="button"
					class="p-2 rounded-full hover:bg-parchment/[0.08] text-sand hover:text-parchment transition-colors"
					onclick={() => playerStore.toggleMute()}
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
					class="w-44 brass-slider"
					aria-label="Volume"
				/>
			</div>
		</div>
	</div>
{/if}
