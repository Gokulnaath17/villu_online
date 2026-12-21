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
			? `p-2.5 rounded-full bg-white/5 hover:bg-white/10 transition-colors relative ${isActive ? 'text-sky-400' : 'text-zinc-300 hover:text-white'}`
			: `p-2 rounded-full hover:bg-white/10 transition-colors relative flex items-center gap-1.5 ${isActive ? 'text-sky-400' : 'text-zinc-400 hover:text-white'}`}
		title={statusLabel}
		aria-label="Sleep timer"
		aria-expanded={isOpen}
	>
		<Moon class={variant === 'expanded' ? 'w-6 h-6' : 'w-4.5 h-4.5'} />
		{#if variant === 'dock' && isActive && !isEndOfTrack}
			<span class="hidden sm:inline text-[11px] font-mono text-sky-400 leading-none">
				{formatTime(remainingSec)}
			</span>
		{/if}
		{#if isActive}
			<span
				class={variant === 'dock' && !isEndOfTrack
					? 'absolute top-1 right-1 w-2 h-2 rounded-full bg-sky-400 sm:hidden'
					: 'absolute top-1 right-1 w-2 h-2 rounded-full bg-sky-400'}
			></span>
		{/if}
	</button>

	{#if isOpen}
		<div
			class="absolute right-0 z-50 w-60 rounded-2xl bg-zinc-900/95 backdrop-blur-xl border border-white/10 shadow-2xl p-3 space-y-2.5 animate-in fade-in zoom-in-95 duration-150 {direction === 'up' ? 'bottom-full mb-3' : 'top-full mt-3'}"
			role="dialog"
			aria-label="Sleep Timer"
		>
			<div class="flex items-center justify-between px-1">
				<div>
					<p class="text-xs font-bold text-white flex items-center gap-1.5">
						<Moon class="w-3.5 h-3.5 text-sky-400" />
						Sleep Timer
					</p>
					<p class="text-[11px] font-mono {isActive ? 'text-sky-400' : 'text-zinc-500'} mt-0.5">
						{statusLabel}
					</p>
				</div>
				<button
					type="button"
					onclick={() => (isOpen = false)}
					class="p-1 rounded-lg hover:bg-white/10 text-zinc-400 hover:text-white transition-colors"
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
						class="px-3 py-2 rounded-xl bg-white/5 hover:bg-sky-500/20 border border-white/5 hover:border-sky-500/30 text-xs font-semibold text-zinc-200 hover:text-sky-300 transition-colors"
					>
						{mins} min
					</button>
				{/each}
			</div>

			<button
				type="button"
				onclick={selectEndOfTrack}
				class="w-full px-3 py-2 rounded-xl border text-xs font-semibold transition-colors {isEndOfTrack ? 'bg-sky-500/20 border-sky-500/30 text-sky-300' : 'bg-white/5 hover:bg-sky-500/20 border-white/5 hover:border-sky-500/30 text-zinc-200 hover:text-sky-300'}"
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
					class="flex-1 min-w-0 bg-zinc-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-sky-500"
				/>
				<button
					type="submit"
					disabled={!customMinutes}
					class="px-2.5 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-white text-xs font-semibold transition-colors disabled:opacity-40"
				>
					Set
				</button>
			</form>

			{#if isActive}
				<button
					type="button"
					onclick={handleCancel}
					class="w-full px-3 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-xs font-semibold text-rose-400 transition-colors"
				>
					Turn off timer
				</button>
			{/if}
		</div>
	{/if}
</div>
