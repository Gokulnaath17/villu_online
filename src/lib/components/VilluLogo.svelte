<script lang="ts">
	interface Props {
		size?: 'sm' | 'md' | 'lg' | 'xl';
		variant?: 'badge' | 'mark' | 'watermark';
		playing?: boolean;
		class?: string;
	}

	let { size = 'md', variant = 'badge', playing = false, class: className = '' }: Props = $props();

	const sizeClasses: Record<string, string> = {
		sm: 'w-8 h-8 rounded-lg',
		md: 'w-10 h-10 rounded-xl',
		lg: 'w-14 h-14 rounded-2xl',
		xl: 'w-20 h-20 rounded-3xl'
	};

	const iconSizes: Record<string, string> = {
		sm: 'w-5 h-5',
		md: 'w-6 h-6',
		lg: 'w-9 h-9',
		xl: 'w-12 h-12'
	};
</script>

{#if variant === 'watermark'}
	<svg
		viewBox="0 0 280 180"
		fill="none"
		xmlns="http://www.w3.org/2000/svg"
		aria-hidden="true"
		class={className}
	>
		<!-- Flowing Villu bow curve -->
		<path
			d="M18 148C56 26 224 26 262 148"
			stroke="currentColor"
			stroke-width="6"
			stroke-linecap="round"
		/>
		<path
			d="M28 146C62 42 218 42 252 146"
			stroke="currentColor"
			stroke-opacity="0.35"
			stroke-width="2"
			stroke-linecap="round"
		/>
		<!-- Taut bowstring -->
		<path
			d="M20 146Q140 164 260 146"
			stroke="currentColor"
			stroke-opacity="0.55"
			stroke-width="2"
			stroke-linecap="round"
		/>
		<!-- Hanging salangai bells -->
		<g stroke="currentColor" stroke-opacity="0.6" stroke-width="1.5">
			<line x1="88" y1="74" x2="88" y2="92" />
			<line x1="114" y1="62" x2="114" y2="82" />
			<line x1="140" y1="56" x2="140" y2="79" />
			<line x1="166" y1="62" x2="166" y2="82" />
			<line x1="192" y1="74" x2="192" y2="92" />
		</g>
		<circle cx="88" cy="96" r="5" fill="currentColor" fill-opacity="0.45" />
		<circle cx="114" cy="86" r="5.5" fill="currentColor" fill-opacity="0.65" />
		<circle cx="140" cy="84" r="7" fill="currentColor" fill-opacity="0.85" />
		<circle cx="166" cy="86" r="5.5" fill="currentColor" fill-opacity="0.65" />
		<circle cx="192" cy="96" r="5" fill="currentColor" fill-opacity="0.45" />
		<!-- Sound ripples -->
		<path
			d="M96 164Q140 176 184 164"
			stroke="currentColor"
			stroke-opacity="0.35"
			stroke-width="2"
			stroke-linecap="round"
		/>
	</svg>
{:else if variant === 'mark'}
	<svg
		viewBox="0 0 64 64"
		fill="none"
		xmlns="http://www.w3.org/2000/svg"
		aria-hidden="true"
		class={className}
	>
		<path
			d="M10 43C16 17 48 17 54 43"
			stroke="#E5A93C"
			stroke-width="4.2"
			stroke-linecap="round"
		/>
		<path
			d="M11 42.5Q32 46 53 42.5"
			stroke="#F5EFE6"
			stroke-opacity="0.8"
			stroke-width="1.8"
			stroke-linecap="round"
		/>
		<path d="M22.5 23v3M32 19v2.5M41.5 23v3" stroke="#E5A93C" stroke-width="1.4" stroke-linecap="round" />
		<circle cx="22.5" cy="28.5" r="2.9" fill="#D94E3B" />
		<circle cx="32" cy="24.5" r="3.4" fill="#F3C365" />
		<circle cx="41.5" cy="28.5" r="2.9" fill="#D94E3B" />
		<path d="M23 50c3 2.2 15 2.2 18 0" stroke="#E5A93C" stroke-opacity="0.6" stroke-width="1.8" stroke-linecap="round" />
	</svg>
{:else}
	<div
		class="relative flex items-center justify-center shrink-0 bg-gradient-to-br from-[#2a1f18] via-[#1c1410] to-[#120e0b] border border-brass/30 shadow-lg shadow-black/40 {sizeClasses[size]} {playing ? 'ring-2 ring-brass/25' : ''} {className}"
	>
		<svg
			viewBox="0 0 64 64"
			fill="none"
			xmlns="http://www.w3.org/2000/svg"
			aria-hidden="true"
			class="{iconSizes[size]} transition-transform duration-500 {playing ? 'scale-105' : ''}"
		>
			<path
				d="M10 43C16 17 48 17 54 43"
				stroke="#E5A93C"
				stroke-width="4.2"
				stroke-linecap="round"
			/>
			<path
				d="M11 42.5Q32 46 53 42.5"
				stroke="#F5EFE6"
				stroke-opacity="0.78"
				stroke-width="1.8"
				stroke-linecap="round"
			/>
			<path d="M22.5 23v3M32 19v2.5M41.5 23v3" stroke="#E5A93C" stroke-width="1.4" stroke-linecap="round" />
			<circle cx="22.5" cy="28.5" r="2.9" fill="#D94E3B" class={playing ? 'animate-pulse' : ''} />
			<circle cx="32" cy="24.5" r="3.4" fill="#F3C365" />
			<circle cx="41.5" cy="28.5" r="2.9" fill="#D94E3B" class={playing ? 'animate-pulse' : ''} />
			<path d="M23 50c3 2.2 15 2.2 18 0" stroke="#E5A93C" stroke-opacity="0.6" stroke-width="1.8" stroke-linecap="round" />
		</svg>
	</div>
{/if}
