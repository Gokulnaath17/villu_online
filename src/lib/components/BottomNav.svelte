<script lang="ts">
	import { page } from '$app/state';
	import { Home, Search, Library, Car } from '@lucide/svelte';

	const navItems = [
		{ href: '/', label: 'Home', icon: Home, match: (p: string) => p === '/' },
		{ href: '/search', label: 'Search', icon: Search, match: (p: string) => p.startsWith('/search') },
		{
			href: '/library',
			label: 'Library',
			icon: Library,
			match: (p: string) => p.startsWith('/library') || p.startsWith('/playlist')
		},
		{ href: '/car-ride', label: 'Drive', icon: Car, match: (p: string) => p.startsWith('/car-ride') }
	];
</script>

<nav
	aria-label="Mobile Navigation"
	class="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#120e0c]/95 backdrop-blur-2xl border-t border-parchment/[0.08] pb-safe"
>
	<div class="grid grid-cols-4 h-16 px-2">
		{#each navItems as item (item.href)}
			{@const active = item.match(page.url.pathname)}
			{@const Icon = item.icon}
			<a
				href={item.href}
				class="relative flex flex-col items-center justify-center gap-1 min-h-[44px] rounded-xl transition-colors {active ? 'text-brass' : 'text-sand/80 active:text-parchment'}"
				aria-current={active ? 'page' : undefined}
			>
				{#if active}
					<span class="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-[2.5px] rounded-b-full bg-brass"></span>
				{/if}
				<Icon class="w-5 h-5 {active ? 'stroke-[2.3]' : 'stroke-[1.9]'}" />
				<span class="text-[11px] font-semibold tracking-tight leading-none">{item.label}</span>
			</a>
		{/each}
	</div>
</nav>
