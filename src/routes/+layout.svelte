<script lang="ts">
	import './layout.css';
	import favicon from '#lib/assets/favicon.svg';
	import type { LayoutProps } from './$types';
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { playerStore } from '#lib/stores/player.svelte';
	import { libraryStore } from '#lib/stores/library.svelte';
	import { devChoiceStore } from '#lib/stores/dev-choice.svelte';
	import Sidebar from '#lib/components/Sidebar.svelte';
	import NavBar from '#lib/components/NavBar.svelte';
	import BottomNav from '#lib/components/BottomNav.svelte';
	import PlayerDock from '#lib/components/PlayerDock.svelte';
	import PlayerExpanded from '#lib/components/PlayerExpanded.svelte';
	import QueueDrawer from '#lib/components/QueueDrawer.svelte';
	import { Sparkles } from '@lucide/svelte';

	let { children }: LayoutProps = $props();

	let isAuthPage = $derived(page.url.pathname === '/login');
	let isCarModePage = $derived(page.url.pathname.startsWith('/car-ride'));
	let user = $derived(page.data.user);
	let hasActiveTrack = $derived(!!playerStore.currentTrack);

	let hasInitialized = false;
	$effect(() => {
		if (!isAuthPage && user) {
			playerStore.setDirectAudioMode(true);
			if (!hasInitialized) {
				hasInitialized = true;
				playerStore.init();
				libraryStore.loadAll();
				devChoiceStore.load();
			}
		}
	});

	onMount(() => {
		function handleKeyDown(e: KeyboardEvent) {
			if (page.url.pathname === '/login') return;
			const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
			if (tag === 'input' || tag === 'textarea' || (e.target as HTMLElement)?.isContentEditable) {
				return;
			}

			if (e.key === '/') {
				const searchEl = document.querySelector<HTMLInputElement>('input[data-global-search]');
				if (searchEl) {
					e.preventDefault();
					searchEl.focus();
				}
			} else if (e.code === 'Space') {
				e.preventDefault();
				playerStore.togglePlay();
			} else if (e.code === 'ArrowRight') {
				e.preventDefault();
				playerStore.seek(playerStore.position + 5);
			} else if (e.code === 'ArrowLeft') {
				e.preventDefault();
				playerStore.seek(Math.max(0, playerStore.position - 5));
			} else if (e.code === 'ArrowUp') {
				e.preventDefault();
				playerStore.setVolume(Math.min(1, playerStore.volume + 0.05));
			} else if (e.code === 'ArrowDown') {
				e.preventDefault();
				playerStore.setVolume(Math.max(0, playerStore.volume - 0.05));
			} else if (e.code === 'KeyM') {
				e.preventDefault();
				playerStore.toggleMute();
			}
		}

		window.addEventListener('keydown', handleKeyDown);
		return () => {
			window.removeEventListener('keydown', handleKeyDown);
		};
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>Villu Online — Villupaatukaran Soundstage</title>
</svelte:head>

{#if isAuthPage}
	<main class="min-h-dvh h-dvh w-full bg-obsidian text-parchment overflow-y-auto">
		{@render children()}
	</main>
{:else if isCarModePage}
	<main class="h-dvh w-full bg-obsidian text-parchment overflow-hidden">
		{@render children()}
	</main>
{:else}
	<div class="relative flex h-dvh w-full bg-obsidian text-parchment overflow-hidden font-sans">
		<!-- Subtle stage ambient glows -->
		<div
			class="pointer-events-none fixed -top-40 right-0 w-[34rem] h-[34rem] rounded-full bg-brass/[0.045] blur-3xl z-0"
		></div>
		<div
			class="pointer-events-none fixed -bottom-44 left-1/4 w-[30rem] h-[30rem] rounded-full bg-kumkum/[0.04] blur-3xl z-0"
		></div>
		<div class="pointer-events-none fixed inset-0 stage-grain opacity-40 z-0"></div>

		<!-- Left Sidebar (PC) -->
		<Sidebar />

		<!-- Main Stage Column -->
		<div class="relative z-10 flex-1 flex flex-col min-w-0 h-full overflow-hidden">
			<!-- Top Bar -->
			<NavBar />

			<!-- Main Viewport Scroll Container -->
			<main
				class="flex-1 overflow-y-auto px-4 pt-4 sm:px-6 sm:pt-6 lg:px-10 lg:pt-8 transition-[padding] duration-200 {hasActiveTrack
					? 'pb-[calc(152px+env(safe-area-inset-bottom))] md:pb-28'
					: 'pb-[calc(88px+env(safe-area-inset-bottom))] md:pb-12'}"
			>
				<div class="max-w-[1400px] mx-auto w-full">
					{@render children()}
				</div>
			</main>
		</div>

		<!-- Floating Notice Toast (Dev Choice / Download WIP) -->
		{#if devChoiceStore.notice}
			<div
				class="fixed left-1/2 -translate-x-1/2 z-50 pointer-events-none animate-in fade-in slide-in-from-bottom duration-200 max-w-[90vw] {hasActiveTrack
					? 'bottom-[calc(146px+env(safe-area-inset-bottom))] md:bottom-24'
					: 'bottom-[calc(80px+env(safe-area-inset-bottom))] md:bottom-8'}"
				role="status"
				aria-live="polite"
			>
				<div class="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-kudam/95 border border-brass/30 shadow-2xl shadow-black/60 backdrop-blur-xl text-xs font-semibold text-parchment">
					<Sparkles class="w-3.5 h-3.5 text-brass shrink-0" />
					<span class="truncate">{devChoiceStore.notice}</span>
				</div>
			</div>
		{/if}

		<!-- Persistent Player Bar (PC dock / Android mini-player above bottom nav) -->
		<PlayerDock />

		<!-- Android Mobile Bottom Navigation -->
		<BottomNav />

		<!-- Queue Sliding Panel -->
		<QueueDrawer />

		<!-- Expanded Fullscreen Player -->
		<PlayerExpanded />
	</div>
{/if}
