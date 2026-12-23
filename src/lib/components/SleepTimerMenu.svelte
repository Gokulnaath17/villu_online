<script lang="ts">
	import { playerStore } from '#lib/stores/player.svelte';
	import { formatTime } from '#lib/utils';
	import { Moon, X } from '@lucide/svelte';

	interface Props {
		variant?: 'dock' | 'expanded';
		direction?: 'up' | 'down';
	}

	let { variant = 'dock', direction = 'up' }: Props = $props();

	const PRESETS = [15, 30, 45, 60];

	let isOpen = $state(false);
	let customMinutes = $state('');
	let rootEl = $state<HTMLDivElement | null>(null);

	let isActive = $derived(playerStore.sleepTimerActive);
	let isEndOfTrack = $derived(playerStore.sleepTimerEndOfTrack);
	let remainingSec = $derived(playerStore.sleepTimerRemainingSec);

	let statusLabel = $derived(
		isEndOfTrack
			? 'Stops at end of track'
			: isActive
				? `Stops in ${formatTime(remainingSec)}`
				: 'Sleep timer off'
	);

	function handleWindowClick(e: MouseEvent) {
		if (isOpen && rootEl && !rootEl.contains(e.target as Node)) {
			isOpen = false;
		}
	}

	function handleWindowKeyDown(e: KeyboardEvent) {
		if (isOpen && e.key === 'Escape') {
			isOpen = false;
		}
	}

	function selectPreset(minutes: number) {
		playerStore.setSleepTimer(minutes);
		customMinutes = '';
		isOpen = false;
	}

	function selectEndOfTrack() {
		playerStore.setSleepTimerEndOfTrack();
		customMinutes = '';
		isOpen = false;
	}

	function handleCustomSubmit(e: SubmitEvent) {
		e.preventDefault();
		const mins = parseInt(customMinutes, 10);
		if (!isNaN(mins) && mins > 0 && mins <= 720) {
			playerStore.setSleepTimer(mins);
			customMinutes = '';
			isOpen = false;
		}
	}

	function handleCancel() {
		playerStore.cancelSleepTimer();
		isOpen = false;
	}
</script>

<svelte:window onclick={handleWindowClick} onkeydown={handleWindowKeyDown} />

<div class="relative shrink-0" bind:this={rootEl}>
	<button
		type="button"
		onclick={() => (isOpen = !isOpen)}
		class={variant === 'expanded'
			? `w-11 h-11 rounded-full bg-parchment/[0.06] hover:bg-parchment/[0.12] border border-parchment/[0.08] flex items-center justify-center transition-colors relative ${isActive ? 'text-brass border-brass/30' : 'text-parchment'}`
			: `p-2 rounded-full hover:bg-parchment/[0.08] transition-colors relative flex items-center gap-1.5 ${isActive ? 'text-brass' : 'text-sand hover:text-parchment'}`}
		title={statusLabel}
		aria-label="Sleep timer"
		aria-expanded={isOpen}
	>
		<Moon class={variant === 'expanded' ? 'w-5 h-5' : 'w-4.5 h-4.5'} />
		{#if variant === 'dock' && isActive && !isEndOfTrack}
			<span class="hidden sm:inline text-[11px] font-mono tabular-nums text-brass leading-none">
				{formatTime(remainingSec)}
			</span>
		{/if}
		{#if isActive}
			<span
				class={variant === 'dock' && !isEndOfTrack
					? 'absolute top-1 right-1 w-2 h-2 rounded-full bg-brass sm:hidden'
					: 'absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-brass'}
			></span>
		{/if}
	</button>

	{#if isOpen}
		<div
			class="absolute right-0 z-50 w-[min(15.5rem,calc(100vw-2rem))] rounded-2xl bg-kudam/98 backdrop-blur-2xl border border-parchment/10 shadow-2xl shadow-black/70 p-3.5 space-y-2.5 animate-in fade-in zoom-in-95 duration-150 {direction === 'up'
				? 'bottom-full mb-3'
				: 'top-full mt-3'}"
			role="dialog"
			aria-label="Sleep Timer"
		>
			<div class="flex items-center justify-between px-0.5">
				<div>
					<p class="text-xs font-bold text-parchment flex items-center gap-1.5">
						<Moon class="w-3.5 h-3.5 text-brass" />
						Sleep Timer
					</p>
					<p class="text-[11px] font-mono tabular-nums {isActive ? 'text-brass' : 'text-ash'} mt-0.5">
						{statusLabel}
					</p>
				</div>
				<button
					type="button"
					onclick={() => (isOpen = false)}
					class="p-1.5 rounded-lg hover:bg-parchment/10 text-sand hover:text-parchment transition-colors"
					aria-label="Close sleep timer menu"
				>
					<X class="w-3.5 h-3.5" />
				</button>
			</div>

			<div class="grid grid-cols-2 gap-1.5">
				{#each PRESETS as mins}
					<button
						type="button"
						onclick={() => selectPreset(mins)}
						class="px-3 py-2 rounded-xl bg-parchment/[0.05] hover:bg-brass/15 border border-parchment/[0.06] hover:border-brass/30 text-xs font-semibold text-parchment hover:text-brass-bright transition-colors"
					>
						{mins} min
					</button>
				{/each}
			</div>

			<button
				type="button"
				onclick={selectEndOfTrack}
				class="w-full px-3 py-2 rounded-xl border text-xs font-semibold transition-colors {isEndOfTrack
					? 'bg-brass/18 border-brass/35 text-brass-bright'
					: 'bg-parchment/[0.05] hover:bg-brass/15 border-parchment/[0.06] hover:border-brass/30 text-parchment hover:text-brass-bright'}"
			>
				End of track
			</button>

			<form onsubmit={handleCustomSubmit} class="flex items-center gap-1.5 pt-0.5">
				<input
					type="number"
					min="1"
					max="720"
					bind:value={customMinutes}
					placeholder="Custom min..."
					class="flex-1 min-w-0 bg-obsidian border border-parchment/10 rounded-xl px-2.5 py-1.5 text-xs text-parchment placeholder-ash focus:outline-none focus:border-brass/60"
				/>
				<button
					type="submit"
					disabled={!customMinutes}
					class="px-3 py-1.5 rounded-xl bg-brass hover:bg-brass-bright text-obsidian text-xs font-bold transition-colors disabled:opacity-40"
				>
					Set
				</button>
			</form>

			{#if isActive}
				<button
					type="button"
					onclick={handleCancel}
					class="w-full px-3 py-1.5 rounded-xl bg-kumkum/12 hover:bg-kumkum/20 border border-kumkum/25 text-xs font-semibold text-kumkum-bright transition-colors"
				>
					Turn off timer
				</button>
			{/if}
		</div>
	{/if}
</div>
