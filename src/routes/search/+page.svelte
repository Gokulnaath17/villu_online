<script lang="ts">
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { playerStore } from '#lib/stores/player.svelte';
	import TrackCard from '#lib/components/TrackCard.svelte';
	import type { SongTrack } from '#lib/types';
	import { Search, Play, Sparkles, X, AlertCircle, RotateCw } from '@lucide/svelte';

	let query = $state('');
	let results = $state<SongTrack[]>([]);
	let isLoading = $state(false);
	let hasSearched = $state(false);
	let searchError = $state<string | null>(null);
	let lastLoadedQuery: string | null = null;
	let searchRequestId = 0;

	const quickTags = [
		'Ilaiyaraaja',
		'A.R. Rahman',
		'Anirudh Ravichander',
		'Yuvan Shankar Raja',
		'Harris Jayaraj',
		'Tamil Folk Hits',
		'Tamil Chill Lofi'
	];

	async function performSearch(searchTerm: string) {
		const term = searchTerm.trim();
		if (!term) {
			results = [];
			hasSearched = false;
			searchError = null;
			return;
		}

		const requestId = ++searchRequestId;
		isLoading = true;
		hasSearched = true;
		searchError = null;
		try {
			const res = await fetch(`/api/search?q=${encodeURIComponent(term)}`);
			if (requestId !== searchRequestId) return;
			if (res.ok) {
				results = (await res.json()) as SongTrack[];
			} else {
				let msg = `Search failed (${res.status})`;
				try {
					const errData = (await res.json()) as { message?: string };
					if (errData?.message) msg = errData.message;
				} catch {
					// keep default message
				}
				searchError = msg;
				results = [];
			}
		} catch (err) {
			if (requestId !== searchRequestId) return;
			console.error('Search error:', err);
			searchError = 'Could not reach search service. Please try again.';
			results = [];
		} finally {
			if (requestId === searchRequestId) {
				isLoading = false;
			}
		}
	}

	$effect(() => {
		const qParam = page.url.searchParams.get('q') ?? '';
		if (qParam !== lastLoadedQuery) {
			lastLoadedQuery = qParam;
			query = qParam;
			if (qParam.trim()) {
				performSearch(qParam);
			} else {
				results = [];
				hasSearched = false;
			}
		}
	});

	function handleSubmit(e?: SubmitEvent) {
		if (e) e.preventDefault();
		const term = query.trim();
		if (!term) return;

		const currentParam = page.url.searchParams.get('q') ?? '';
		if (currentParam === term) {
			performSearch(term);
		} else {
			goto(`/search?q=${encodeURIComponent(term)}`);
		}
	}

	function handleTagClick(tag: string) {
		query = tag;
		const currentParam = page.url.searchParams.get('q') ?? '';
		if (currentParam === tag) {
			performSearch(tag);
		} else {
			goto(`/search?q=${encodeURIComponent(tag)}`);
		}
	}

	function handleClear() {
		query = '';
		if (page.url.searchParams.has('q')) {
			goto('/search');
		} else {
			results = [];
			hasSearched = false;
		}
	}

	function playAll() {
		if (results.length > 0) {
			playerStore.playTrack(results[0], results, 0);
		}
	}
</script>

<div class="space-y-7 sm:space-y-8 animate-in fade-in duration-200">
	<!-- Search Stage -->
	<div class="space-y-4">
		<div>
			<p class="text-[11px] uppercase tracking-[0.2em] text-brass/80 font-semibold">Discover</p>
			<h2 class="font-display text-2xl sm:text-3xl lg:text-4xl font-semibold text-parchment mt-1">
				Search Music
			</h2>
		</div>

		<form onsubmit={handleSubmit} class="relative max-w-2xl group">
			<Search class="w-5 h-5 text-sand group-focus-within:text-brass absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none transition-colors" />
			<input
				type="search"
				data-global-search
				enterkeyhint="search"
				bind:value={query}
				placeholder="Search songs, artists, or soundtracks..."
				class="w-full bg-kudam border border-parchment/10 rounded-2xl pl-12 pr-28 py-3.5 text-sm sm:text-base text-parchment placeholder-ash focus:outline-none focus:border-brass/60 focus:ring-2 focus:ring-brass/15 transition-all shadow-xl shadow-black/30"
			/>
			<div class="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
				{#if query}
					<button
						type="button"
						onclick={handleClear}
						class="w-8 h-8 rounded-full flex items-center justify-center text-sand hover:text-parchment hover:bg-parchment/10 transition-colors"
						title="Clear search"
						aria-label="Clear search"
					>
						<X class="w-4 h-4" />
					</button>
				{/if}
				<button
					type="submit"
					class="px-3.5 py-2 rounded-xl text-xs font-bold bg-brass text-obsidian hover:bg-brass-bright transition-colors cursor-pointer shadow-sm"
				>
					Search
				</button>
			</div>
		</form>

		<!-- Quick Mood / Artist Chips -->
		<div class="flex items-center gap-2 overflow-x-auto no-scrollbar sm:flex-wrap pb-1">
			<span class="text-xs text-ash font-medium mr-0.5 flex items-center gap-1 shrink-0">
				<Sparkles class="w-3 h-3 text-brass" />
				Popular:
			</span>
			{#each quickTags as tag}
				<button
					type="button"
					class="shrink-0 px-3 py-1.5 rounded-full text-xs font-medium bg-kudam/80 hover:bg-brass/15 text-sand hover:text-brass-bright border border-parchment/[0.08] hover:border-brass/30 transition-all"
					onclick={() => handleTagClick(tag)}
				>
					{tag}
				</button>
			{/each}
		</div>
	</div>

	<!-- Results -->
	{#if isLoading}
		<div class="space-y-3">
			<div class="h-4 w-36 rounded skeleton-warm"></div>
			<div class="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
				{#each [0, 1, 2, 3, 4, 5] as i}
					<div class="h-[68px] rounded-2xl skeleton-warm"></div>
				{/each}
			</div>
		</div>
	{:else if hasSearched}
		{#if results.length > 0}
			<section class="space-y-4">
				<div class="flex items-center justify-between border-b border-parchment/[0.06] pb-2.5">
					<h3 class="text-xs font-semibold uppercase tracking-[0.16em] text-sand tabular-nums">
						{results.length} {results.length === 1 ? 'Result' : 'Results'}
					</h3>
					<button
						type="button"
						class="text-xs font-semibold text-obsidian bg-brass hover:bg-brass-bright flex items-center gap-1.5 px-3.5 py-1.5 rounded-full transition-colors shadow-sm"
						onclick={playAll}
					>
						<Play class="w-3 h-3 fill-obsidian translate-x-[0.5px]" />
						Play All
					</button>
				</div>

				<div class="grid grid-cols-1 lg:grid-cols-2 gap-x-4 gap-y-1.5">
					{#each results as track, idx}
						<TrackCard {track} index={idx} queueContext={results} showIndex={true} />
					{/each}
				</div>
			</section>
		{:else if searchError}
			<div class="py-16 flex flex-col items-center justify-center text-center text-sand space-y-3">
				<AlertCircle class="w-10 h-10 text-kumkum-bright stroke-1.5" />
				<p class="font-display text-lg text-parchment">{searchError}</p>
				<button
					type="button"
					onclick={() => performSearch(query)}
					class="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-brass text-obsidian text-xs font-bold hover:bg-brass-bright transition-colors"
				>
					<RotateCw class="w-3.5 h-3.5" />
					Try Again
				</button>
			</div>
		{:else}
			<div class="py-16 flex flex-col items-center justify-center text-center text-sand">
				<Search class="w-10 h-10 mb-3 text-ash stroke-1" />
				<p class="font-display text-lg text-parchment">No matches for “{query}”</p>
				<p class="text-xs text-ash mt-1">Try another title, artist, or tap one of the popular picks above.</p>
			</div>
		{/if}
	{/if}
</div>
