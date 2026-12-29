<script lang="ts">
	import { page } from '$app/state';
	import { libraryStore } from '#lib/stores/library.svelte';
	import { playerStore } from '#lib/stores/player.svelte';
	import VilluLogo from '#lib/components/VilluLogo.svelte';
	import { PERSONAL_STORAGE_PLAYLIST_ID, PERSONAL_STORAGE_PLAYLIST_NAME } from '#lib/track-id';
	import { Home, Search, Library, Heart, Plus, LogOut, Shield, Car, HardDrive } from '@lucide/svelte';

	let isCreatingPlaylist = $state(false);
	let newPlaylistName = $state('');
	let user = $derived(page.data.user);

	async function handleCreatePlaylist(e: SubmitEvent) {
		e.preventDefault();
		if (!newPlaylistName.trim()) return;
		await libraryStore.createPlaylist(newPlaylistName.trim());
		newPlaylistName = '';
		isCreatingPlaylist = false;
	}

	function isActive(path: string, exact = false) {
		return exact ? page.url.pathname === path : page.url.pathname.startsWith(path);
	}
</script>

<aside
	aria-label="Sidebar Navigation"
	class="relative z-20 hidden md:flex w-64 lg:w-[272px] bg-stage/95 border-r border-parchment/[0.07] flex-col h-full shrink-0 select-none"
>
	<!-- Brand Header -->
	<a href="/" class="px-6 pt-6 pb-5 flex items-center gap-3 group">
		<VilluLogo size="md" playing={playerStore.isPlaying} />
		<div class="min-w-0">
			<h1 class="font-display text-lg font-semibold tracking-tight text-parchment leading-none">
				Villu <span class="text-brass">Online</span>
			</h1>
			<p class="font-tamil text-[10px] text-brass/65 tracking-wide mt-1 truncate">
				வில்லுப்பாட்டுக்காரன்
			</p>
		</div>
	</a>

	<!-- Main Navigation Links -->
	<nav class="px-3 py-1 space-y-1">
		<a
			href="/"
			class="relative flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all {isActive('/', true)
				? 'bg-brass/[0.12] text-parchment'
				: 'text-sand hover:text-parchment hover:bg-parchment/[0.04]'}"
		>
			{#if isActive('/', true)}
				<span class="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-brass"></span>
			{/if}
			<Home class="w-4 h-4 shrink-0 {isActive('/', true) ? 'text-brass' : ''}" />
			Home
		</a>

		<a
			href="/search"
			class="relative flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all {isActive('/search')
				? 'bg-brass/[0.12] text-parchment'
				: 'text-sand hover:text-parchment hover:bg-parchment/[0.04]'}"
		>
			{#if isActive('/search')}
				<span class="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-brass"></span>
			{/if}
			<Search class="w-4 h-4 shrink-0 {isActive('/search') ? 'text-brass' : ''}" />
			Search
		</a>

		<a
			href="/library"
			class="relative flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all {isActive('/library')
				? 'bg-brass/[0.12] text-parchment'
				: 'text-sand hover:text-parchment hover:bg-parchment/[0.04]'}"
		>
			{#if isActive('/library')}
				<span class="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-brass"></span>
			{/if}
			<Library class="w-4 h-4 shrink-0 {isActive('/library') ? 'text-brass' : ''}" />
			Your Library
		</a>

		<a
			href="/car-ride"
			class="relative flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all {isActive('/car-ride')
				? 'bg-brass/[0.14] text-brass border border-brass/25'
				: 'text-sand hover:text-parchment hover:bg-parchment/[0.04]'}"
		>
			<Car class="w-4 h-4 shrink-0 text-brass/90" />
			Car Mode
		</a>

		{#if user?.role === 'admin'}
			<a
				href="/admin"
				class="relative flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all {isActive('/admin')
					? 'bg-brass/[0.14] text-brass border border-brass/25'
					: 'text-sand hover:text-parchment hover:bg-parchment/[0.04]'}"
			>
				{#if isActive('/admin')}
					<span class="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-brass"></span>
				{/if}
				<Shield class="w-4 h-4 shrink-0 {isActive('/admin') ? 'text-brass' : ''}" />
				Admin Center
			</a>
		{/if}
	</nav>

	<!-- Quick Liked Songs & Personal Storage Cards -->
	<div class="px-3 pt-3 space-y-1.5">
		<a
			href="/library"
			class="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-parchment/[0.03] hover:bg-parchment/[0.06] border border-parchment/[0.06] text-sm font-medium text-parchment/90 hover:text-parchment transition-all"
		>
			<div class="w-7 h-7 rounded-lg bg-gradient-to-br from-kumkum to-terracotta flex items-center justify-center shrink-0 shadow-sm shadow-kumkum/30">
				<Heart class="w-3.5 h-3.5 text-parchment fill-parchment" />
			</div>
			<span class="truncate">Liked Songs</span>
			{#if libraryStore.likedIds.size > 0}
				<span class="ml-auto text-[11px] text-sand font-mono tabular-nums">{libraryStore.likedIds.size}</span>
			{/if}
		</a>

		{#if libraryStore.storagePlaylist}
			{@const storageActive = page.url.pathname === `/playlist/${PERSONAL_STORAGE_PLAYLIST_ID}`}
			<a
				href="/playlist/{PERSONAL_STORAGE_PLAYLIST_ID}"
				class="flex items-center gap-3 px-3 py-2.5 rounded-xl border text-sm font-medium transition-all {storageActive
					? 'bg-brass/[0.12] border-brass/30 text-brass-bright'
					: 'bg-parchment/[0.025] hover:bg-parchment/[0.06] border-parchment/[0.06] text-parchment/85 hover:text-parchment'}"
			>
				<div class="w-7 h-7 rounded-lg bg-gradient-to-br from-brass/30 to-[#3d2914] border border-brass/25 flex items-center justify-center shrink-0">
					<HardDrive class="w-3.5 h-3.5 text-brass-bright" />
				</div>
				<span class="truncate text-[13px]">{PERSONAL_STORAGE_PLAYLIST_NAME}</span>
				{#if (libraryStore.storagePlaylist.tracksCount ?? 0) > 0}
					<span class="ml-auto text-[11px] text-sand font-mono tabular-nums">{libraryStore.storagePlaylist.tracksCount}</span>
				{/if}
			</a>
		{/if}
	</div>

	<!-- Divider -->
	<div class="mx-5 my-4 border-t border-parchment/[0.06]"></div>

	<!-- Playlists Header -->
	<div class="px-5 pb-2 flex items-center justify-between">
		<span class="text-[10px] uppercase tracking-[0.16em] font-semibold text-ash">Playlists</span>
		<button
			type="button"
			class="p-1.5 rounded-lg hover:bg-brass/15 text-sand hover:text-brass transition-colors"
			onclick={() => (isCreatingPlaylist = !isCreatingPlaylist)}
			title="Create Playlist"
			aria-label="Create Playlist"
		>
			<Plus class="w-4 h-4" />
		</button>
	</div>

	<!-- Inline Create Playlist Form -->
	{#if isCreatingPlaylist}
		<form onsubmit={handleCreatePlaylist} class="px-4 py-2 space-y-2 animate-in fade-in duration-150">
			<input
				type="text"
				bind:value={newPlaylistName}
				placeholder="Playlist name..."
				class="w-full bg-kudam border border-parchment/10 rounded-xl px-3 py-2 text-xs text-parchment placeholder-ash focus:outline-none focus:border-brass/60"
			/>
			<div class="flex justify-end gap-1.5">
				<button
					type="button"
					class="px-2.5 py-1 text-xs text-sand hover:text-parchment"
					onclick={() => (isCreatingPlaylist = false)}
				>
					Cancel
				</button>
				<button
					type="submit"
					class="px-3 py-1 text-xs font-semibold bg-brass text-obsidian rounded-lg hover:bg-brass-bright transition-colors"
				>
					Save
				</button>
			</div>
		</form>
	{/if}

	<!-- Playlists Scroll List -->
	<div class="flex-1 overflow-y-auto px-3 py-1 space-y-0.5 min-h-0">
		{#if libraryStore.playlists.length === 0}
			<p class="px-3 py-3 text-xs text-ash italic">No custom playlists yet</p>
		{:else}
			{#each libraryStore.playlists as pl}
				{@const plActive = page.url.pathname === `/playlist/${pl.id}`}
				<a
					href="/playlist/{pl.id}"
					class="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-colors truncate {plActive
						? 'bg-brass/[0.12] text-brass'
						: 'text-sand hover:text-parchment hover:bg-parchment/[0.04]'}"
				>
					<span class="truncate">{pl.name}</span>
					{#if pl.tracksCount !== undefined && pl.tracksCount > 0}
						<span class="text-[10px] text-ash font-mono tabular-nums ml-2">{pl.tracksCount}</span>
					{/if}
				</a>
			{/each}
		{/if}
	</div>

	<!-- Bottom User & Status -->
	<div class="p-4 border-t border-parchment/[0.06] space-y-3 shrink-0 bg-obsidian/35">
		{#if user}
			<div class="flex items-center justify-between gap-2">
				<div class="flex items-center gap-2.5 min-w-0">
					<div class="w-8 h-8 rounded-full bg-brass/15 text-brass border border-brass/30 flex items-center justify-center font-bold text-xs uppercase shrink-0">
						{(user.name || user.username || 'U').slice(0, 1)}
					</div>
					<div class="min-w-0">
						<p class="text-xs font-semibold text-parchment truncate">{user.name || user.username}</p>
						<p class="text-[10px] text-ash truncate">@{user.username}</p>
					</div>
				</div>
				<a
					href="/logout"
					class="p-2 rounded-lg text-sand hover:text-kumkum-bright hover:bg-kumkum/10 transition-colors"
					title="Sign out"
					aria-label="Sign out"
				>
					<LogOut class="w-4 h-4" />
				</a>
			</div>
		{/if}
		<div class="flex items-center justify-between text-[11px] text-ash">
			<div class="flex items-center gap-2">
				<span class="w-1.5 h-1.5 rounded-full bg-leaf"></span>
				<span>Connected to Edge</span>
			</div>
			<span class="font-mono text-[10px] text-ash/80">v0.2</span>
		</div>
	</div>
</aside>
