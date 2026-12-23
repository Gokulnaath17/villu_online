<script lang="ts">
	import { queueStore } from '#lib/stores/queue.svelte';
	import { playerStore } from '#lib/stores/player.svelte';
	import { formatTime } from '#lib/utils';
	import PlayingBars from '#lib/components/PlayingBars.svelte';
	import { X, Trash2, ArrowUp, ArrowDown, Music, Play } from '@lucide/svelte';

	let tracks = $derived(queueStore.tracks);
	let currentIndex = $derived(queueStore.currentIndex);

	function handleMove(from: number, to: number) {
		queueStore.reorder(from, to);
	}

	function handleRemove(index: number) {
		queueStore.removeAt(index);
	}

	function handleClearUpcoming() {
		queueStore.clearUpcoming();
	}
</script>

{#if playerStore.isQueueOpen}
	<!-- Backdrop -->
	<button
		type="button"
		aria-label="Close queue backdrop"
		class="fixed inset-0 z-40 bg-black/55 backdrop-blur-[2px] animate-in fade-in duration-150"
		onclick={() => playerStore.setQueueOpen(false)}
	></button>

	<aside
		aria-label="Playback Queue"
		class="fixed inset-y-0 right-0 z-50 h-dvh w-full sm:w-[410px] bg-stage/98 backdrop-blur-2xl border-l border-parchment/[0.09] shadow-2xl flex flex-col pt-safe pb-safe animate-in slide-in-from-right duration-200"
	>
		<!-- Header -->
		<div class="flex items-center justify-between px-5 py-4 border-b border-parchment/[0.08] shrink-0">
			<div>
				<h3 class="font-display text-lg font-semibold text-parchment flex items-center gap-2">
					<Music class="w-4 h-4 text-brass" />
					Playback Queue
				</h3>
				<p class="text-xs text-sand mt-0.5 tabular-nums">
					{tracks.length} {tracks.length === 1 ? 'song' : 'songs'} lined up
				</p>
			</div>

			<div class="flex items-center gap-1">
				{#if tracks.length > 1}
					<button
						type="button"
						class="w-10 h-10 rounded-xl flex items-center justify-center hover:bg-kumkum/15 text-sand hover:text-kumkum-bright transition-colors"
						onclick={handleClearUpcoming}
						title="Clear upcoming tracks"
						aria-label="Clear upcoming tracks"
					>
						<Trash2 class="w-4 h-4" />
					</button>
				{/if}
				<button
					type="button"
					class="w-10 h-10 rounded-xl flex items-center justify-center hover:bg-parchment/[0.08] text-sand hover:text-parchment transition-colors"
					onclick={() => playerStore.setQueueOpen(false)}
					title="Close queue"
					aria-label="Close queue"
				>
					<X class="w-5 h-5" />
				</button>
			</div>
		</div>

		<!-- Tracks List -->
		<div class="flex-1 overflow-y-auto p-3 space-y-1.5">
			{#if tracks.length === 0}
				<div class="h-64 flex flex-col items-center justify-center text-center p-6 text-sand">
					<Music class="w-10 h-10 mb-3 text-ash stroke-1" />
					<p class="font-display text-base text-parchment">Your queue is quiet</p>
					<p class="text-xs text-ash mt-1">Play any song or add tracks to line them up</p>
				</div>
			{:else}
				{#each tracks as track, idx (track.videoId + '-' + idx)}
					{@const isCurrent = idx === currentIndex}
					<div
						class="group relative flex items-center gap-3 px-2.5 py-2 rounded-2xl transition-all duration-150 {isCurrent
							? 'bg-brass/[0.11] border border-brass/25'
							: 'border border-transparent hover:bg-parchment/[0.05]'}"
					>
						<!-- Thumbnail -->
						<div
							class="relative w-12 h-12 rounded-xl overflow-hidden shrink-0 bg-kudam cursor-pointer ring-1 ring-parchment/[0.08]"
							onclick={() => playerStore.playIndex(idx)}
							role="button"
							tabindex="0"
							onkeydown={(e) => e.key === 'Enter' && playerStore.playIndex(idx)}
						>
							<img src={track.thumbnail} alt={track.title} class="w-full h-full object-cover" />
							{#if isCurrent}
								<div class="absolute inset-0 bg-obsidian/55 flex items-center justify-center">
									<PlayingBars size="sm" />
								</div>
							{:else}
								<div class="absolute inset-0 bg-obsidian/45 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
									<Play class="w-4 h-4 text-parchment fill-parchment translate-x-[1px]" />
								</div>
							{/if}
						</div>

						<!-- Details -->
						<div
							class="flex-1 min-w-0 cursor-pointer"
							onclick={() => playerStore.playIndex(idx)}
							role="button"
							tabindex="0"
							onkeydown={(e) => e.key === 'Enter' && playerStore.playIndex(idx)}
						>
							<h4
								class="text-xs sm:text-sm font-semibold line-clamp-1 leading-snug {isCurrent
									? 'text-brass-bright'
									: 'text-parchment'}"
								title={track.title}
							>
								{track.title}
							</h4>
							<p class="text-[11px] sm:text-xs text-sand truncate mt-0.5" title={track.artist}>
								{track.artist}
							</p>
						</div>

						<!-- Duration (desktop) -->
						<span class="hidden sm:inline text-[11px] font-mono tabular-nums text-ash shrink-0">
							{formatTime(track.duration)}
						</span>

						<!-- Reorder / Remove Controls (ALWAYS visible on Android touch, hover on PC) -->
						<div class="flex items-center md:opacity-0 md:group-hover:opacity-100 focus-within:opacity-100 transition-opacity gap-0.5 shrink-0">
							{#if idx > 0}
								<button
									type="button"
									class="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-parchment/[0.1] text-sand hover:text-parchment"
									onclick={() => handleMove(idx, idx - 1)}
									title="Move up"
									aria-label="Move up"
								>
									<ArrowUp class="w-3.5 h-3.5" />
								</button>
							{/if}
							{#if idx < tracks.length - 1}
								<button
									type="button"
									class="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-parchment/[0.1] text-sand hover:text-parchment"
									onclick={() => handleMove(idx, idx + 1)}
									title="Move down"
									aria-label="Move down"
								>
									<ArrowDown class="w-3.5 h-3.5" />
								</button>
							{/if}
							<button
								type="button"
								class="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-kumkum/15 text-sand hover:text-kumkum-bright"
								onclick={() => handleRemove(idx)}
								title="Remove"
								aria-label="Remove from queue"
							>
								<X class="w-3.5 h-3.5" />
							</button>
						</div>
					</div>
				{/each}
			{/if}
		</div>
	</aside>
{/if}
