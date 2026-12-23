<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import VilluLogo from '#lib/components/VilluLogo.svelte';
	import { playerStore } from '#lib/stores/player.svelte';
	import { Search, LogOut, Shield, Car } from '@lucide/svelte';

	let searchQuery = $state('');
	let user = $derived(page.data.user);

	function handleSearchSubmit(e: SubmitEvent) {
		e.preventDefault();
		if (!searchQuery.trim()) return;
		goto(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
	}
</script>

<header
	class="sticky top-0 z-20 shrink-0 bg-stage/85 backdrop-blur-xl border-b border-parchment/[0.06] pt-safe"
>
	<div class="h-14 md:h-16 px-4 sm:px-6 lg:px-10 flex items-center justify-between gap-4">
		<!-- Android Mobile Brand Lockup -->
		<a href="/" class="flex items-center gap-2.5 md:hidden min-w-0">
			<VilluLogo size="sm" playing={playerStore.isPlaying} />
			<div class="min-w-0">
				<p class="font-display text-base font-semibold tracking-tight text-parchment leading-none truncate">
					Villu <span class="text-brass">Online</span>
				</p>
			</div>
		</a>

		<!-- PC Desktop Search Pill (hidden on /search to avoid duplicate input) -->
		<div class="hidden md:flex flex-1 max-w-lg items-center">
			{#if !page.url.pathname.startsWith('/search')}
				<form onsubmit={handleSearchSubmit} class="w-full relative group">
					<Search class="w-4 h-4 text-sand group-focus-within:text-brass absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none transition-colors" />
					<input
						type="search"
						data-global-search
						enterkeyhint="search"
						bind:value={searchQuery}
						placeholder="Search songs, artists, albums..."
						class="w-full bg-kudam/85 border border-parchment/[0.09] rounded-full pl-11 pr-12 py-2.5 text-sm text-parchment placeholder-ash focus:outline-none focus:border-brass/60 focus:ring-2 focus:ring-brass/15 transition-all"
					/>
					<kbd
						class="hidden lg:inline-flex items-center justify-center absolute right-3.5 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded-md text-[10px] font-mono text-ash bg-obsidian/60 border border-parchment/[0.08] pointer-events-none"
					>
						/
					</kbd>
				</form>
			{:else}
				<span class="text-xs uppercase tracking-[0.16em] text-ash font-semibold">Explore Soundstage</span>
			{/if}
		</div>

		<!-- PC Right Quick Actions -->
		<div class="hidden md:flex items-center gap-2.5 shrink-0">
			<a
				href="/car-ride"
				class="inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-semibold border border-brass/25 bg-brass/[0.08] hover:bg-brass/[0.16] text-brass transition-colors"
			>
				<Car class="w-3.5 h-3.5" />
				<span>Car Mode</span>
			</a>
		</div>

		<!-- Android Mobile Compact Utility Actions (Admin & Sign out) -->
		<div class="flex items-center gap-1 md:hidden shrink-0">
			{#if user?.role === 'admin'}
				<a
					href="/admin"
					class="w-10 h-10 rounded-xl flex items-center justify-center transition-colors {page.url.pathname.startsWith('/admin')
						? 'bg-brass/15 text-brass'
						: 'text-sand active:text-parchment active:bg-parchment/[0.06]'}"
					title="Admin Center"
					aria-label="Admin Center"
				>
					<Shield class="w-5 h-5" />
				</a>
			{/if}
			<a
				href="/logout"
				class="w-10 h-10 rounded-xl flex items-center justify-center text-sand active:text-kumkum-bright active:bg-kumkum/10 transition-colors"
				title="Sign out"
				aria-label="Sign out"
			>
				<LogOut class="w-5 h-5" />
			</a>
		</div>
	</div>
</header>
