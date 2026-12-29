<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { playerStore } from '#lib/stores/player.svelte';
	import { libraryStore } from '#lib/stores/library.svelte';
	import { queueStore } from '#lib/stores/queue.svelte';
	import { devChoiceStore } from '#lib/stores/dev-choice.svelte';
	import TrackCard from '#lib/components/TrackCard.svelte';
	import VilluLogo from '#lib/components/VilluLogo.svelte';
	import PlayingBars from '#lib/components/PlayingBars.svelte';
	import { getGreeting, formatTime } from '#lib/utils';
	import { PERSONAL_STORAGE_PLAYLIST_ID } from '#lib/track-id';
	import type { SongTrack } from '#lib/types';
	import {
		Play,
		Pause,
		Sparkles,
		History,
		Compass,
		Heart,
		ListPlus,
		Car,
		Pencil,
		Trash2,
		Check,
		X,
		HardDrive,
		ChevronRight
	} from '@lucide/svelte';

	interface Section {
		title: string;
		tracks: SongTrack[];
	}

	let sections = $state<Section[]>([]);
	let isLoadingHome = $state(true);
	let isEditingNote = $state(false);
	let noteDraft = $state('');

	let user = $derived(page.data.user);
	let isAdmin = $derived(user?.role === 'admin');
	let displayName = $derived(user?.name || user?.username || '');
	let greeting = $state(getGreeting());

	let devChoice = $derived(devChoiceStore.choice);
	let devTrack = $derived(devChoice?.track ?? null);
	let isDevCurrent = $derived(devTrack ? playerStore.currentTrack?.videoId === devTrack.videoId : false);
	let isDevPlaying = $derived(isDevCurrent && playerStore.isPlaying);
	let isDevLiked = $derived(devTrack ? libraryStore.isLiked(devTrack.videoId) : false);
	let storagePlaylist = $derived(libraryStore.storagePlaylist);

	onMount(() => {
		greeting = getGreeting();

		const interval = setInterval(() => {
			greeting = getGreeting();
		}, 60_000);

		libraryStore.loadHistory();
		devChoiceStore.load();

		(async () => {
			isLoadingHome = true;
			try {
				const res = await fetch('/api/home');
				if (res.ok) {
					sections = await res.json();
				}
			} catch (err) {
				console.warn('Home fetch error:', err);
			} finally {
				isLoadingHome = false;
			}
		})();

		return () => {
			clearInterval(interval);
		};
	});

	function playAll(tracks: SongTrack[]) {
		if (tracks.length > 0) {
			playerStore.playTrack(tracks[0], tracks, 0);
		}
	}

	function playDevChoice() {
		if (!devTrack) return;
		if (isDevCurrent) {
			playerStore.togglePlay();
		} else {
			playerStore.playTrack(devTrack, [devTrack], 0);
		}
	}

	function openNoteEditor() {
		noteDraft = devChoice?.note || '';
		isEditingNote = true;
	}

	async function saveNote(e: SubmitEvent) {
		e.preventDefault();
		const ok = await devChoiceStore.updateNote(noteDraft);
		if (ok) isEditingNote = false;
	}

	async function clearPick() {
		isEditingNote = false;
		await devChoiceStore.clearChoice();
	}
</script>

<div class="space-y-8 sm:space-y-10 animate-in fade-in duration-300">
	<!-- Villupaatukaran Hero Stage -->
	<section
		class="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#231914] via-[#17120f] to-[#110d0b] px-5 py-7 sm:px-9 sm:py-10 border border-parchment/[0.08] shadow-2xl shadow-black/50"
	>
		<!-- Warm atmospheric glows -->
		<div
			class="pointer-events-none absolute -top-20 -right-12 w-72 h-72 rounded-full bg-brass/[0.12] blur-3xl"
		></div>
		<div
			class="pointer-events-none absolute -bottom-24 left-12 w-64 h-64 rounded-full bg-kumkum/[0.1] blur-3xl"
		></div>

		<!-- Subtle Villu Bow Watermark -->
		<VilluLogo
			variant="watermark"
			class="pointer-events-none hidden sm:block absolute -right-6 -bottom-4 w-72 lg:w-80 text-brass/[0.14]"
		/>

		<div class="relative z-10 max-w-2xl space-y-3.5 sm:space-y-4">
			<div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brass/[0.12] border border-brass/25 text-brass text-[11px] font-semibold">
				<Sparkles class="w-3 h-3" />
				<span class="font-tamil tracking-normal">வில்லுப்பாட்டுக்காரன்</span>
				<span class="text-brass/40">•</span>
				<span class="uppercase tracking-wider text-[10px]">Soundstage</span>
			</div>

			<h2 class="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-parchment leading-[1.12]">
				{greeting}{displayName ? `, ${displayName}` : ''}
			</h2>

			<p class="text-sm sm:text-base text-sand max-w-xl leading-relaxed">
				Songs woven like bow-string tales — stream effortlessly with warm focus, gapless playback, and zero clutter.
			</p>

			<div class="flex items-center flex-wrap gap-2.5 pt-1">
				{#if libraryStore.history.length > 0}
					<button
						type="button"
						onclick={() => playAll(libraryStore.history)}
						class="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-brass hover:bg-brass-bright text-obsidian font-bold text-xs sm:text-sm shadow-lg shadow-brass/20 active:scale-95 transition-all"
					>
						<Play class="w-4 h-4 fill-obsidian translate-x-[1px]" />
						Resume Listening
					</button>
				{/if}
				<a
					href="/car-ride"
					class="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-parchment/[0.06] hover:bg-parchment/[0.11] border border-parchment/[0.1] text-parchment font-semibold text-xs sm:text-sm transition-all"
				>
					<Car class="w-4 h-4 text-brass" />
					Car Mode
				</a>
			</div>
		</div>
	</section>

	<!-- Developer's Choice ("Gokul's Pick") Spotlight -->
	{#if devTrack}
		<section class="space-y-3">
			<div class="flex items-center justify-between gap-2">
				<h3 class="font-display text-lg sm:text-xl font-semibold text-parchment flex items-center gap-2">
					<Sparkles class="w-4.5 h-4.5 text-brass" />
					Developer's Choice
				</h3>
				<span class="text-[11px] font-medium text-brass/90 bg-brass/[0.1] border border-brass/25 px-2.5 py-1 rounded-full shrink-0">
					{devChoice?.pickedBy || 'Gokul'}'s Pick
				</span>
			</div>

			<div
				class="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#261a13] via-[#1c1512] to-[#171210] border border-brass/25 p-4 sm:p-6 shadow-xl shadow-black/40"
			>
				<div class="pointer-events-none absolute -left-16 -top-16 w-56 h-56 rounded-full bg-brass/[0.09] blur-3xl"></div>

				<div class="relative z-10 flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6">
					<!-- Artwork -->
					<button
						type="button"
						onclick={playDevChoice}
						class="relative w-24 h-24 sm:w-28 sm:h-28 rounded-2xl overflow-hidden shrink-0 bg-kudam ring-2 ring-brass/30 shadow-2xl group self-start sm:self-center"
						aria-label={isDevPlaying ? "Pause Developer's Choice" : "Play Developer's Choice"}
					>
						<img
							src={devTrack.thumbnail}
							alt={devTrack.title}
							class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
						/>
						<div class="absolute inset-0 bg-obsidian/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
							{#if isDevPlaying}
								<Pause class="w-7 h-7 text-brass-bright fill-brass-bright" />
							{:else}
								<Play class="w-7 h-7 text-brass-bright fill-brass-bright translate-x-[1px]" />
							{/if}
						</div>
					</button>

					<!-- Track Info & Optional Note -->
					<div class="flex-1 min-w-0 space-y-1.5">
						<div class="flex items-center gap-2 text-[10px] uppercase tracking-[0.18em] text-brass/85 font-bold">
							{#if isDevPlaying}
								<PlayingBars size="sm" />
								<span>Now Spinning</span>
							{:else}
								<span>Curated by {devChoice?.pickedBy || 'Gokul'}</span>
							{/if}
							{#if devTrack.duration > 0}
								<span class="text-ash font-mono tabular-nums tracking-normal">• {formatTime(devTrack.duration)}</span>
							{/if}
						</div>

						<h4 class="font-display text-xl sm:text-2xl font-semibold text-parchment line-clamp-2 sm:line-clamp-1 leading-tight">
							{devTrack.title}
						</h4>
						<p class="text-xs sm:text-sm text-sand truncate">{devTrack.artist}</p>

						{#if devChoice?.note && !isEditingNote}
							<p class="text-xs sm:text-[13px] text-parchment/80 italic pt-1 leading-relaxed max-w-xl">
								“{devChoice.note}”
							</p>
						{/if}

						{#if isEditingNote && isAdmin}
							<form onsubmit={saveNote} class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-2 max-w-lg">
								<input
									type="text"
									bind:value={noteDraft}
									maxlength="160"
									placeholder="Add a short note (e.g. Late night loop)..."
									class="flex-1 bg-obsidian border border-brass/30 rounded-xl px-3 py-2 text-xs text-parchment placeholder-ash focus:outline-none focus:border-brass"
								/>
								<div class="flex items-center gap-1.5">
									<button
										type="submit"
										class="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-brass text-obsidian text-xs font-bold hover:bg-brass-bright transition-colors"
									>
										<Check class="w-3.5 h-3.5" />
										Save
									</button>
									<button
										type="button"
										onclick={() => (isEditingNote = false)}
										class="p-2 rounded-xl bg-parchment/[0.06] text-sand hover:text-parchment transition-colors"
										aria-label="Cancel note edit"
									>
										<X class="w-3.5 h-3.5" />
									</button>
								</div>
							</form>
						{/if}
					</div>

					<!-- Actions -->
					<div class="flex items-center flex-wrap gap-2 shrink-0 pt-1 sm:pt-0">
						<button
							type="button"
							onclick={playDevChoice}
							class="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-brass hover:bg-brass-bright text-obsidian font-bold text-xs sm:text-sm shadow-lg shadow-brass/20 active:scale-95 transition-all"
						>
							{#if isDevPlaying}
								<Pause class="w-4 h-4 fill-obsidian" />
								Pause
							{:else}
								<Play class="w-4 h-4 fill-obsidian translate-x-[1px]" />
								Play
							{/if}
						</button>

						<button
							type="button"
							onclick={() => libraryStore.toggleLike(devTrack)}
							class="w-10 h-10 rounded-full bg-parchment/[0.06] hover:bg-parchment/[0.12] border border-parchment/[0.08] flex items-center justify-center transition-colors {isDevLiked ? 'text-kumkum border-kumkum/30' : 'text-sand hover:text-parchment'}"
							title={isDevLiked ? 'Unlike' : 'Like'}
							aria-label={isDevLiked ? 'Unlike track' : 'Like track'}
						>
							<Heart class="w-4.5 h-4.5 {isDevLiked ? 'fill-kumkum' : ''}" />
						</button>

						<button
							type="button"
							onclick={() => {
								queueStore.addToQueue(devTrack);
								devChoiceStore.showNotice(`Queued: ${devTrack.title}`);
							}}
							class="w-10 h-10 rounded-full bg-parchment/[0.06] hover:bg-parchment/[0.12] border border-parchment/[0.08] flex items-center justify-center text-sand hover:text-parchment transition-colors"
							title="Add to Queue"
							aria-label="Add to Queue"
						>
							<ListPlus class="w-4.5 h-4.5" />
						</button>

						{#if isAdmin}
							<button
								type="button"
								onclick={openNoteEditor}
								class="w-10 h-10 rounded-full bg-parchment/[0.06] hover:bg-brass/15 border border-parchment/[0.08] flex items-center justify-center text-sand hover:text-brass transition-colors"
								title="Edit pick note"
								aria-label="Edit pick note"
							>
								<Pencil class="w-4 h-4" />
							</button>
							<button
								type="button"
								onclick={clearPick}
								class="w-10 h-10 rounded-full bg-parchment/[0.06] hover:bg-kumkum/15 border border-parchment/[0.08] flex items-center justify-center text-sand hover:text-kumkum-bright transition-colors"
								title="Clear Developer's Choice"
								aria-label="Clear Developer's Choice"
							>
								<Trash2 class="w-4 h-4" />
							</button>
						{/if}
					</div>
				</div>
			</div>
		</section>
	{:else if isAdmin && devChoiceStore.isLoaded}
		<section class="rounded-2xl border border-dashed border-brass/30 bg-brass/[0.04] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
			<div class="flex items-start gap-3">
				<div class="w-9 h-9 rounded-xl bg-brass/15 text-brass flex items-center justify-center shrink-0">
					<Sparkles class="w-4 h-4" />
				</div>
				<div>
					<h3 class="text-sm font-semibold text-parchment">No Developer's Choice set yet</h3>
					<p class="text-xs text-sand mt-0.5">
						Pick any song from Home, Search, or Library → <span class="text-brass font-semibold">⋮ → Set as Dev's Choice</span> to feature it here.
					</p>
				</div>
			</div>
			<a
				href="/search"
				class="inline-flex items-center justify-center px-3.5 py-2 rounded-full bg-brass/15 hover:bg-brass/25 border border-brass/30 text-brass text-xs font-semibold transition-colors shrink-0"
			>
				Browse Songs
			</a>
		</section>
	{/if}

	<!-- Subtle Personal Object Storage Strip -->
	{#if storagePlaylist}
		<section aria-label="Personal Object Storage">
			<div class="flex items-center justify-between gap-3 px-3.5 py-2.5 sm:px-4 sm:py-3 rounded-2xl bg-kudam/50 hover:bg-kudam/80 border border-parchment/[0.06] hover:border-brass/20 transition-all">
				<a
					href="/playlist/{PERSONAL_STORAGE_PLAYLIST_ID}"
					class="flex items-center gap-3 min-w-0 flex-1 group"
				>
					<div class="w-9 h-9 rounded-xl bg-gradient-to-br from-brass/25 to-[#332212] border border-brass/20 flex items-center justify-center shrink-0">
						<HardDrive class="w-4 h-4 text-brass" />
					</div>
					<div class="min-w-0">
						<p class="text-xs sm:text-[13px] font-semibold text-parchment/90 group-hover:text-parchment truncate">
							{storagePlaylist.name}
						</p>
						<p class="text-[11px] text-ash truncate tabular-nums">
							{storagePlaylist.tracksCount || 0} {storagePlaylist.tracksCount === 1 ? 'track' : 'tracks'} · Private bucket
						</p>
					</div>
				</a>

				<div class="flex items-center gap-1.5 shrink-0">
					{#if storagePlaylist.tracks && storagePlaylist.tracks.length > 0}
						<button
							type="button"
							onclick={() => playAll(storagePlaylist.tracks!)}
							class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-parchment/[0.06] hover:bg-brass hover:text-obsidian border border-parchment/[0.08] text-parchment/90 text-[11px] font-semibold transition-all"
							title="Play Personal Object Storage"
							aria-label="Play Personal Object Storage"
						>
							<Play class="w-3 h-3 fill-current translate-x-[0.5px]" />
							Play
						</button>
					{/if}
					<a
						href="/playlist/{PERSONAL_STORAGE_PLAYLIST_ID}"
						class="w-8 h-8 rounded-full flex items-center justify-center text-sand hover:text-brass hover:bg-parchment/[0.06] transition-colors"
						aria-label="Open Personal Object Storage"
					>
						<ChevronRight class="w-4 h-4" />
					</a>
				</div>
			</div>
		</section>
	{/if}

	<!-- Recently Played Quick-Pick Grid -->
	{#if libraryStore.history.length > 0}
		<section class="space-y-4">
			<div class="flex items-center justify-between">
				<h3 class="font-display text-lg sm:text-xl font-semibold text-parchment flex items-center gap-2">
					<History class="w-4.5 h-4.5 text-brass" />
					Recently Played
				</h3>
				<button
					type="button"
					class="text-xs font-semibold text-sand hover:text-brass flex items-center gap-1.5 transition-colors"
					onclick={() => playAll(libraryStore.history)}
				>
					<Play class="w-3.5 h-3.5 fill-current" />
					Play all
				</button>
			</div>

			<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3">
				{#each libraryStore.history.slice(0, 6) as track, idx}
					{@const isCurrent = playerStore.currentTrack?.videoId === track.videoId}
					{@const isPlaying = isCurrent && playerStore.isPlaying}
					<button
						type="button"
						onclick={() =>
							isCurrent ? playerStore.togglePlay() : playerStore.playTrack(track, libraryStore.history, idx)}
						class="group flex items-center gap-3 p-2 pr-3 rounded-2xl border transition-all text-left {isCurrent
							? 'bg-brass/[0.11] border-brass/30'
							: 'bg-kudam/75 hover:bg-kudam-hover border-parchment/[0.06] hover:border-parchment/[0.12]'}"
					>
						<div class="relative w-13 h-13 rounded-xl overflow-hidden shrink-0 bg-obsidian shadow-sm">
							<img src={track.thumbnail} alt={track.title} class="w-full h-full object-cover" loading="lazy" />
							<div
								class="absolute inset-0 bg-obsidian/45 flex items-center justify-center transition-opacity {isPlaying
									? 'opacity-100'
									: 'opacity-0 group-hover:opacity-100'}"
							>
								{#if isPlaying}
									<PlayingBars size="sm" />
								{:else}
									<Play class="w-4 h-4 text-brass-bright fill-brass-bright translate-x-[1px]" />
								{/if}
							</div>
						</div>
						<div class="flex-1 min-w-0">
							<p class="text-xs sm:text-[13px] font-semibold truncate {isCurrent ? 'text-brass-bright' : 'text-parchment'}">
								{track.title}
							</p>
							<p class="text-[11px] text-sand truncate mt-0.5">{track.artist}</p>
						</div>
					</button>
				{/each}
			</div>
		</section>
	{/if}

	<!-- Home Discovery Sections -->
	{#if isLoadingHome}
		<div class="space-y-8">
			{#each [0, 1] as s}
				<div class="space-y-4">
					<div class="h-6 w-48 rounded-lg skeleton-warm"></div>
					<div class="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
						{#each [0, 1, 2, 3] as r}
							<div class="h-[68px] rounded-2xl skeleton-warm"></div>
						{/each}
					</div>
				</div>
			{/each}
		</div>
	{:else}
		{#each sections as sec}
			{#if sec.tracks.length > 0}
				<section class="space-y-4">
					<div class="flex items-center justify-between border-b border-parchment/[0.06] pb-2.5">
						<h3 class="font-display text-lg sm:text-xl font-semibold text-parchment flex items-center gap-2">
							<Compass class="w-4.5 h-4.5 text-brass" />
							{sec.title}
						</h3>
						<button
							type="button"
							class="text-xs font-semibold text-sand hover:text-brass flex items-center gap-1.5 transition-colors"
							onclick={() => playAll(sec.tracks)}
						>
							<Play class="w-3.5 h-3.5 fill-current" />
							Play all
						</button>
					</div>

					<div class="grid grid-cols-1 lg:grid-cols-2 gap-x-4 gap-y-1.5">
						{#each sec.tracks as track, idx}
							<TrackCard {track} index={idx} queueContext={sec.tracks} showIndex={true} />
						{/each}
					</div>
				</section>
			{/if}
		{/each}
	{/if}
</div>
