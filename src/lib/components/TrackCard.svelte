<script lang="ts">
	import { tick } from 'svelte';
	import { page } from '$app/state';
	import type { SongTrack } from '#lib/types';
	import { playerStore } from '#lib/stores/player.svelte';
	import { queueStore } from '#lib/stores/queue.svelte';
	import { libraryStore } from '#lib/stores/library.svelte';
	import { devChoiceStore } from '#lib/stores/dev-choice.svelte';
	import { formatTime } from '#lib/utils';
	import { isB2TrackId } from '#lib/track-id';
	import PlayingBars from '#lib/components/PlayingBars.svelte';
	import {
		Play,
		Pause,
		Heart,
		MoreVertical,
		Plus,
		ListPlus,
		Radio,
		Download,
		Trash2,
		Sparkles
	} from '@lucide/svelte';

	interface Props {
		track: SongTrack;
		index?: number;
		queueContext?: SongTrack[];
		showIndex?: boolean;
		onRemove?: () => void;
	}

	let { track, index, queueContext, showIndex = true, onRemove }: Props = $props();

	let isMenuOpen = $state(false);
	let isPlaylistSelectOpen = $state(false);
	let cardEl = $state<HTMLDivElement | null>(null);
	let menuBtnEl = $state<HTMLButtonElement | null>(null);
	let menuEl = $state<HTMLDivElement | null>(null);
	let menuStyle = $state('');

	let user = $derived(page.data.user);
	let isAdmin = $derived(user?.role === 'admin');
	let isCurrent = $derived(playerStore.currentTrack?.videoId === track.videoId);
	let isPlaying = $derived(isCurrent && playerStore.isPlaying);
	let isLiked = $derived(libraryStore.isLiked(track.videoId));
	let isDevChoice = $derived(devChoiceStore.isDevChoice(track.videoId));

	function handlePlay() {
		if (isCurrent) {
			playerStore.togglePlay();
		} else {
			playerStore.playTrack(track, queueContext, index);
		}
	}

	function handleToggleLike(e: MouseEvent) {
		e.stopPropagation();
		libraryStore.toggleLike(track);
	}

	function handleAddToQueue(e: MouseEvent) {
		e.stopPropagation();
		queueStore.addToQueue(track);
		isMenuOpen = false;
	}

	function handlePlayNext(e: MouseEvent) {
		e.stopPropagation();
		queueStore.insertNext(track);
		isMenuOpen = false;
	}

	function handleAddToPlaylist(playlistId: string, e: MouseEvent) {
		e.stopPropagation();
		libraryStore.addTrackToPlaylist(playlistId, track);
		isPlaylistSelectOpen = false;
		isMenuOpen = false;
	}

	function handleDownloadWip(e: MouseEvent) {
		e.stopPropagation();
		isMenuOpen = false;
		devChoiceStore.showNotice('Downloads are currently under work');
	}

	async function handleSetDevChoice(e: MouseEvent) {
		e.stopPropagation();
		isMenuOpen = false;
		await devChoiceStore.setChoice(track);
	}

	function handleRemoveClick(e: MouseEvent) {
		e.stopPropagation();
		onRemove?.();
	}

	function updateMenuPosition() {
		if (!menuBtnEl || typeof window === 'undefined') return;
		const rect = menuBtnEl.getBoundingClientRect();
		const vw = window.innerWidth;
		const vh = window.innerHeight;
		const isMobile = vw < 768;

		// Keep clear of sticky top header, PlayerDock, and Android BottomNav
		const topSafe = isMobile ? 64 : 72;
		const bottomSafe = isMobile
			? playerStore.currentTrack
				? 142
				: 76
			: playerStore.currentTrack
				? 96
				: 16;

		const spaceBelow = vh - bottomSafe - rect.bottom;
		const spaceAbove = rect.top - topSafe;
		const estimatedHeight = isPlaylistSelectOpen ? 360 : 260;

		const openUp = spaceBelow < estimatedHeight && spaceAbove > spaceBelow;
		const rightOffset = Math.max(12, vw - rect.right);

		if (openUp) {
			const maxH = Math.max(150, Math.min(380, spaceAbove - 10));
			menuStyle = `position: fixed; right: ${rightOffset}px; bottom: ${vh - rect.top + 6}px; max-height: ${maxH}px;`;
		} else {
			const maxH = Math.max(150, Math.min(380, spaceBelow - 10));
			menuStyle = `position: fixed; right: ${rightOffset}px; top: ${rect.bottom + 6}px; max-height: ${maxH}px;`;
		}
	}

	async function toggleMenu(e: MouseEvent) {
		e.stopPropagation();
		if (isMenuOpen) {
			isMenuOpen = false;
			isPlaylistSelectOpen = false;
			return;
		}
		isPlaylistSelectOpen = false;
		updateMenuPosition();
		isMenuOpen = true;
		await tick();
		updateMenuPosition();
	}

	function handleWindowClick(e: MouseEvent) {
		if (isMenuOpen && cardEl && !cardEl.contains(e.target as Node)) {
			isMenuOpen = false;
			isPlaylistSelectOpen = false;
		}
	}

	function handleWindowKeyDown(e: KeyboardEvent) {
		if (e.key === 'Escape' && isMenuOpen) {
			isMenuOpen = false;
			isPlaylistSelectOpen = false;
		}
	}

	function handleWindowScroll(e: Event) {
		if (!isMenuOpen) return;
		if (menuEl && e.target instanceof Node && menuEl.contains(e.target)) return;
		isMenuOpen = false;
		isPlaylistSelectOpen = false;
	}

	function handleWindowResize() {
		if (isMenuOpen) updateMenuPosition();
	}
</script>

<svelte:window
	onclick={handleWindowClick}
	onkeydown={handleWindowKeyDown}
	onresize={handleWindowResize}
	onscrollcapture={handleWindowScroll}
/>

<div
	bind:this={cardEl}
	class="group relative flex items-center gap-3 sm:gap-3.5 px-2.5 py-2 sm:px-3.5 sm:py-2.5 rounded-2xl border transition-all duration-150 cursor-pointer select-none {isCurrent
		? 'bg-brass/[0.09] border-brass/25'
		: 'border-transparent hover:bg-parchment/[0.045] hover:border-parchment/[0.06] active:bg-parchment/[0.07]'}"
	onclick={handlePlay}
	role="button"
	tabindex="0"
	onkeydown={(e) => e.key === 'Enter' && handlePlay()}
>
	<!-- Index / Playing Equalizer (PC & wider Android) -->
	{#if showIndex && index !== undefined}
		<div class="hidden sm:flex w-6 items-center justify-center text-xs font-mono tabular-nums text-ash shrink-0">
			{#if isPlaying}
				<PlayingBars size="sm" />
			{:else}
				<span class="group-hover:hidden">{index + 1}</span>
				<Play class="w-3.5 h-3.5 text-brass fill-brass hidden group-hover:block translate-x-[1px]" />
			{/if}
		</div>
	{/if}

	<!-- Thumbnail with hover/active overlay -->
	<div class="relative w-12 h-12 sm:w-13 sm:h-13 rounded-xl overflow-hidden shrink-0 bg-kudam shadow-md ring-1 ring-parchment/[0.08]">
		<img
			src={track.thumbnail}
			alt={track.title}
			class="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
			loading="lazy"
		/>
		{#if isPlaying}
			<div class="absolute inset-0 bg-obsidian/55 flex items-center justify-center sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
				<PlayingBars size="sm" class="sm:hidden" />
				<Pause class="w-5 h-5 text-brass-bright fill-brass-bright hidden sm:block" />
			</div>
		{:else}
			<div
				class="absolute inset-0 bg-obsidian/45 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-150"
			>
				<Play class="w-5 h-5 text-parchment fill-parchment translate-x-[1px]" />
			</div>
		{/if}
	</div>

	<!-- Title & Artist (Maximized room on Android) -->
	<div class="flex-1 min-w-0 pr-1">
		<div class="flex items-center gap-1.5 min-w-0">
			<h4
				class="text-[13px] sm:text-sm font-semibold line-clamp-2 sm:line-clamp-1 leading-snug transition-colors {isCurrent
					? 'text-brass-bright'
					: 'text-parchment'}"
				title={track.title}
			>
				{track.title}
			</h4>
			{#if isDevChoice}
				<span
					class="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-brass/15 text-brass border border-brass/30 shrink-0"
					title="Developer's Choice"
				>
					<Sparkles class="w-2.5 h-2.5" />
					Pick
				</span>
			{/if}
		</div>
		<p class="text-[11px] sm:text-xs text-sand truncate mt-0.5" title={track.artist}>
			{track.artist}
		</p>
	</div>

	<!-- Duration (PC / tablet) -->
	<div class="hidden sm:block text-xs text-ash font-mono tabular-nums tracking-tight shrink-0 pr-1">
		{track.duration > 0 || !isB2TrackId(track.videoId) ? formatTime(track.duration) : '—'}
	</div>

	<!-- Actions Cluster -->
	<div class="flex items-center gap-0.5 shrink-0">
		<!-- Like Button -->
		<button
			type="button"
			class="w-9 h-9 sm:w-9 sm:h-9 rounded-full flex items-center justify-center hover:bg-parchment/[0.08] transition-colors {isLiked
				? 'text-kumkum'
				: 'text-sand hover:text-parchment'}"
			onclick={handleToggleLike}
			title={isLiked ? 'Unlike' : 'Like'}
			aria-label={isLiked ? 'Unlike track' : 'Like track'}
		>
			<Heart class="w-4 h-4 {isLiked ? 'fill-kumkum' : ''}" />
		</button>

		<!-- Download (Under Work — visible inline on sm+, in menu on Android) -->
		<button
			type="button"
			class="hidden sm:flex w-9 h-9 rounded-full items-center justify-center text-ash/80 hover:text-brass hover:bg-brass/10 transition-colors"
			onclick={handleDownloadWip}
			title="Download — Under work"
			aria-label="Download under work"
		>
			<Download class="w-4 h-4 opacity-70" />
		</button>

		<!-- Optional inline Remove action (replaces fragile absolute overlay on playlists) -->
		{#if onRemove}
			<button
				type="button"
				class="hidden sm:flex w-9 h-9 rounded-full items-center justify-center text-ash hover:text-kumkum-bright hover:bg-kumkum/10 transition-colors sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100"
				onclick={handleRemoveClick}
				title="Remove from playlist"
				aria-label="Remove from playlist"
			>
				<Trash2 class="w-4 h-4" />
			</button>
		{/if}

		<!-- More Options Menu -->
		<div class="relative">
			<button
				bind:this={menuBtnEl}
				type="button"
				class="w-9 h-9 rounded-full flex items-center justify-center hover:bg-parchment/[0.08] text-sand hover:text-parchment transition-colors"
				onclick={toggleMenu}
				title="More options"
				aria-label="More options"
				aria-expanded={isMenuOpen}
			>
				<MoreVertical class="w-4 h-4" />
			</button>

			{#if isMenuOpen}
				<div
					bind:this={menuEl}
					style={menuStyle}
					class="w-56 max-w-[calc(100vw-24px)] overflow-y-auto rounded-2xl bg-kudam border border-parchment/15 shadow-[0_20px_50px_rgba(0,0,0,0.85)] py-1.5 z-[60] text-xs text-parchment animate-in fade-in zoom-in-95 duration-150"
					onclick={(e) => e.stopPropagation()}
					onkeydown={(e) => e.stopPropagation()}
					role="menu"
					tabindex="0"
				>
					<button
						type="button"
						class="w-full flex items-center gap-2.5 px-3.5 py-2.5 hover:bg-parchment/[0.07] transition-colors text-left"
						onclick={handlePlayNext}
					>
						<Radio class="w-3.5 h-3.5 text-sand" />
						Play Next
					</button>

					<button
						type="button"
						class="w-full flex items-center gap-2.5 px-3.5 py-2.5 hover:bg-parchment/[0.07] transition-colors text-left"
						onclick={handleAddToQueue}
					>
						<ListPlus class="w-3.5 h-3.5 text-sand" />
						Add to Queue
					</button>

					<button
						type="button"
						class="w-full flex items-center gap-2.5 px-3.5 py-2.5 hover:bg-parchment/[0.07] transition-colors text-left"
						onclick={async (e) => {
							e.stopPropagation();
							isPlaylistSelectOpen = !isPlaylistSelectOpen;
							await tick();
							updateMenuPosition();
						}}
					>
						<Plus class="w-3.5 h-3.5 text-sand" />
						Add to Playlist...
					</button>

					{#if isPlaylistSelectOpen}
						<div class="mx-2 my-1 border-t border-parchment/[0.08] pt-1 max-h-40 overflow-y-auto space-y-0.5">
							{#if libraryStore.playlists.length === 0}
								<div class="px-2 py-1.5 text-[11px] text-ash italic">No playlists yet</div>
							{:else}
								{#each libraryStore.playlists as pl}
									<button
										type="button"
										class="w-full flex items-center px-2.5 py-2 rounded-lg hover:bg-parchment/[0.08] text-left text-parchment/90 truncate"
										onclick={(e) => handleAddToPlaylist(pl.id, e)}
									>
										{pl.name}
									</button>
								{/each}
							{/if}
						</div>
					{/if}

					<!-- Download marked clearly as Under Work -->
					<button
						type="button"
						class="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 hover:bg-parchment/[0.05] text-sand/80 transition-colors text-left border-t border-parchment/[0.06] mt-1"
						onclick={handleDownloadWip}
					>
						<span class="flex items-center gap-2.5">
							<Download class="w-3.5 h-3.5 text-ash" />
							Download
						</span>
						<span class="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-brass/12 text-brass/90 border border-brass/25">
							Under work
						</span>
					</button>

					<!-- Admin-only Set as Developer's Choice -->
					{#if isAdmin}
						<button
							type="button"
							class="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 hover:bg-brass/12 transition-colors text-left border-t border-parchment/[0.06] {isDevChoice
								? 'text-brass-bright'
								: 'text-brass'}"
							onclick={handleSetDevChoice}
						>
							<span class="flex items-center gap-2.5 font-semibold">
								<Sparkles class="w-3.5 h-3.5" />
								{isDevChoice ? "Current Dev's Choice" : "Set as Dev's Choice"}
							</span>
						</button>
					{/if}

					<!-- Mobile Remove from Playlist option -->
					{#if onRemove}
						<button
							type="button"
							class="sm:hidden w-full flex items-center gap-2.5 px-3.5 py-2.5 hover:bg-kumkum/12 text-kumkum-bright transition-colors text-left border-t border-parchment/[0.06]"
							onclick={(e) => {
								isMenuOpen = false;
								handleRemoveClick(e);
							}}
						>
							<Trash2 class="w-3.5 h-3.5" />
							Remove from playlist
						</button>
					{/if}
				</div>
			{/if}
		</div>
	</div>
</div>
