<script lang="ts">
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import type { ActionData, PageData } from './$types';
	import VilluLogo from '#lib/components/VilluLogo.svelte';
	import { Lock, User, KeyRound, ShieldCheck, AlertCircle, ArrowRight, Loader2, Mail } from '@lucide/svelte';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	let isSubmitting = $state(false);
	let redirectTo = $derived(page.url.searchParams.get('redirectTo') || '/');
</script>

<svelte:head>
	<title>{data.isSetupMode ? 'Setup Admin Account' : 'Sign In'} — Villu Online</title>
</svelte:head>

<div class="min-h-dvh w-full flex flex-col items-center justify-center px-4 py-8 sm:p-6 pt-safe pb-safe bg-obsidian text-parchment font-sans relative overflow-hidden">
	<!-- Warm nocturnal stage lighting -->
	<div class="pointer-events-none absolute -top-36 -left-32 w-[26rem] h-[26rem] bg-brass/[0.09] rounded-full blur-3xl"></div>
	<div class="pointer-events-none absolute -bottom-40 -right-28 w-[26rem] h-[26rem] bg-kumkum/[0.08] rounded-full blur-3xl"></div>
	<div class="pointer-events-none fixed inset-0 stage-grain opacity-40"></div>

	<!-- Subtle Villu Bow Watermark -->
	<VilluLogo
		variant="watermark"
		class="pointer-events-none absolute bottom-4 right-4 sm:right-10 w-64 sm:w-80 text-brass/[0.07]"
	/>

	<div class="w-full max-w-md space-y-7 relative z-10 animate-in fade-in zoom-in-95 duration-200">
		<!-- Brand Header -->
		<div class="text-center space-y-3">
			<div class="inline-flex justify-center">
				<VilluLogo size="lg" />
			</div>
			<div>
				<p class="font-tamil text-xs text-brass/80 tracking-wide mb-1">வில்லுப்பாட்டுக்காரன்</p>
				<h1 class="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-parchment">
					Villu <span class="text-brass">Online</span>
				</h1>
			</div>
			<p class="text-xs sm:text-sm text-sand max-w-xs mx-auto leading-relaxed">
				{data.isSetupMode
					? 'Initialize your admin account to set up your personal music cloud.'
					: 'Personal music soundstage. Sign in to start listening.'}
			</p>
		</div>

		<!-- Card Container -->
		<div class="rounded-3xl bg-stage/90 border border-parchment/[0.09] p-6 sm:p-8 shadow-2xl shadow-black/60 backdrop-blur-xl space-y-6">
			{#if form?.error}
				<div class="flex items-start gap-3 p-3.5 rounded-xl bg-kumkum/12 border border-kumkum/30 text-kumkum-bright text-xs animate-in fade-in">
					<AlertCircle class="w-4 h-4 shrink-0 mt-0.5" />
					<span>{form.error}</span>
				</div>
			{/if}

			{#if data.isSetupMode}
				<form
					method="POST"
					action="?/setup"
					use:enhance={() => {
						isSubmitting = true;
						return async ({ update }) => {
							isSubmitting = false;
							await update();
						};
					}}
					class="space-y-4"
				>
					<div class="space-y-1.5">
						<label for="setup-username" class="block text-xs font-semibold text-parchment/90">
							Admin Username
						</label>
						<div class="relative">
							<User class="w-4 h-4 text-ash absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
							<input
								id="setup-username"
								type="text"
								name="username"
								required
								autocomplete="username"
								placeholder="e.g. gokul"
								value={form?.username || ''}
								class="w-full bg-obsidian border border-parchment/10 rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-parchment placeholder-ash focus:outline-none focus:border-brass/70 focus:ring-2 focus:ring-brass/15 transition-all"
							/>
						</div>
					</div>

					<div class="space-y-1.5">
						<label for="setup-name" class="block text-xs font-semibold text-parchment/90">
							Display Name (Optional)
						</label>
						<div class="relative">
							<ShieldCheck class="w-4 h-4 text-ash absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
							<input
								id="setup-name"
								type="text"
								name="name"
								placeholder="e.g. Gokul"
								value={form?.name || ''}
								class="w-full bg-obsidian border border-parchment/10 rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-parchment placeholder-ash focus:outline-none focus:border-brass/70 focus:ring-2 focus:ring-brass/15 transition-all"
							/>
						</div>
					</div>

					<div class="space-y-1.5">
						<label for="setup-email" class="block text-xs font-semibold text-parchment/90">
							Email (Optional)
						</label>
						<div class="relative">
							<Mail class="w-4 h-4 text-ash absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
							<input
								id="setup-email"
								type="email"
								name="email"
								placeholder="you@domain.com"
								value={form?.email || ''}
								class="w-full bg-obsidian border border-parchment/10 rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-parchment placeholder-ash focus:outline-none focus:border-brass/70 focus:ring-2 focus:ring-brass/15 transition-all"
							/>
						</div>
					</div>

					<div class="space-y-1.5">
						<label for="setup-password" class="block text-xs font-semibold text-parchment/90">
							Master Password (min 8 chars)
						</label>
						<div class="relative">
							<Lock class="w-4 h-4 text-ash absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
							<input
								id="setup-password"
								type="password"
								name="password"
								required
								autocomplete="new-password"
								placeholder="••••••••••••"
								class="w-full bg-obsidian border border-parchment/10 rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-parchment placeholder-ash focus:outline-none focus:border-brass/70 focus:ring-2 focus:ring-brass/15 transition-all"
							/>
						</div>
					</div>

					<div class="space-y-1.5">
						<label for="setup-confirm-password" class="block text-xs font-semibold text-parchment/90">
							Confirm Password
						</label>
						<div class="relative">
							<KeyRound class="w-4 h-4 text-ash absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
							<input
								id="setup-confirm-password"
								type="password"
								name="confirmPassword"
								required
								autocomplete="new-password"
								placeholder="••••••••••••"
								class="w-full bg-obsidian border border-parchment/10 rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-parchment placeholder-ash focus:outline-none focus:border-brass/70 focus:ring-2 focus:ring-brass/15 transition-all"
							/>
						</div>
					</div>

					<button
						type="submit"
						disabled={isSubmitting}
						class="w-full mt-2 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-brass hover:bg-brass-bright text-obsidian font-bold text-sm transition-all shadow-lg shadow-brass/20 active:scale-[0.98] disabled:opacity-50"
					>
						{#if isSubmitting}
							<Loader2 class="w-4 h-4 animate-spin" />
							Securing credentials...
						{:else}
							<span>Create Admin & Initialize</span>
							<ArrowRight class="w-4 h-4" />
						{/if}
					</button>
				</form>
			{:else}
				<form
					method="POST"
					action="?/login"
					use:enhance={() => {
						isSubmitting = true;
						return async ({ update }) => {
							isSubmitting = false;
							await update();
						};
					}}
					class="space-y-4"
				>
					<input type="hidden" name="redirectTo" value={redirectTo} />

					<div class="space-y-1.5">
						<label for="login-username" class="block text-xs font-semibold text-parchment/90">
							Username or Email
						</label>
						<div class="relative">
							<User class="w-4 h-4 text-ash absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
							<input
								id="login-username"
								type="text"
								name="username"
								required
								autocomplete="username"
								placeholder="Enter your username"
								value={form?.username || ''}
								class="w-full bg-obsidian border border-parchment/10 rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-parchment placeholder-ash focus:outline-none focus:border-brass/70 focus:ring-2 focus:ring-brass/15 transition-all"
							/>
						</div>
					</div>

					<div class="space-y-1.5">
						<label for="login-password" class="block text-xs font-semibold text-parchment/90">
							Password
						</label>
						<div class="relative">
							<Lock class="w-4 h-4 text-ash absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
							<input
								id="login-password"
								type="password"
								name="password"
								required
								autocomplete="current-password"
								placeholder="Enter your password"
								class="w-full bg-obsidian border border-parchment/10 rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-parchment placeholder-ash focus:outline-none focus:border-brass/70 focus:ring-2 focus:ring-brass/15 transition-all"
							/>
						</div>
					</div>

					<button
						type="submit"
						disabled={isSubmitting}
						class="w-full mt-2 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-brass hover:bg-brass-bright text-obsidian font-bold text-sm transition-all shadow-lg shadow-brass/20 active:scale-[0.98] disabled:opacity-50"
					>
						{#if isSubmitting}
							<Loader2 class="w-4 h-4 animate-spin" />
							Authenticating...
						{:else}
							<span>Sign In</span>
							<ArrowRight class="w-4 h-4" />
						{/if}
					</button>
				</form>
			{/if}
		</div>

		<div class="text-center text-[11px] text-ash">
			<span>Protected by Cloudflare Edge & PBKDF2 cryptography</span>
		</div>
	</div>
</div>
