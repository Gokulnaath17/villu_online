<script lang="ts">
	import { enhance } from '$app/forms';
	import { onMount } from 'svelte';
	import { devChoiceStore } from '#lib/stores/dev-choice.svelte';
	import type { PageProps } from './$types';
	import {
		Shield,
		Users,
		FileText,
		Radio,
		Plus,
		Trash2,
		CheckCircle2,
		XCircle,
		AlertCircle,
		Laptop,
		Music,
		UserCheck,
		UserX,
		KeyRound,
		Sliders,
		Smartphone,
		Lock,
		Sparkles,
		Check,
		Activity,
		Copy,
		Loader2,
		Search,
		Database
	} from '@lucide/svelte';

	interface SearchDiagTier {
		tier: string;
		status: number | null;
		bytes: number;
		parsed: number;
		ok: boolean;
		note?: string;
	}

	interface SearchDiagReport {
		query: string;
		count: number;
		fromCache: string | null;
		hasCookie: boolean;
		allTiersErrored: boolean;
		diagnostics: SearchDiagTier[];
		sample: { videoId: string; title: string; artist: string; thumbnail: string; duration: number } | null;
	}

	let { data, form }: PageProps = $props();

	let activeTab = $state<'users' | 'logs' | 'sessions' | 'history' | 'settings' | 'diagnostics'>('users');
	let isCreateModalOpen = $state(false);
	let devNoteDraft = $state('');

	// Diagnostics state
	let diagQuery = $state('Ilaiyaraaja');
	let diagLoading = $state(false);
	let diagError = $state<string | null>(null);
	let diagReport = $state<SearchDiagReport | null>(null);
	let diagStreamId = $state('BePN-RC56a8');
	let copiedDiag = $state(false);

	onMount(() => {
		devChoiceStore.load();
	});

	$effect(() => {
		if (devChoiceStore.choice?.note !== undefined) {
			devNoteDraft = devChoiceStore.choice.note || '';
		}
	});

	function formatDate(epochSec: number): string {
		if (!epochSec) return 'Never';
		return new Date(epochSec * 1000).toLocaleString('en-US', {
			month: 'short',
			day: 'numeric',
			year: 'numeric',
			hour: '2-digit',
			minute: '2-digit'
		});
	}

	function formatTimeAgo(epochSec: number): string {
		if (!epochSec) return 'Never';
		const diff = Math.floor(Date.now() / 1000 - epochSec);
		if (diff < 60) return `${diff}s ago`;
		if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
		if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
		return `${Math.floor(diff / 86400)}d ago`;
	}

	async function handleSaveDevNote(e: SubmitEvent) {
		e.preventDefault();
		await devChoiceStore.updateNote(devNoteDraft);
	}

	async function runSearchDiag(e?: SubmitEvent) {
		e?.preventDefault();
		const q = diagQuery.trim();
		if (!q) return;
		diagLoading = true;
		diagError = null;
		try {
			const res = await fetch(`/api/search?q=${encodeURIComponent(q)}&debug=1`, { cache: 'no-store' });
			if (!res.ok) {
				diagError = `HTTP ${res.status}: ${await res.text().catch(() => 'Request failed')}`;
				diagReport = null;
			} else {
				diagReport = (await res.json()) as SearchDiagReport;
			}
		} catch (err: any) {
			diagError = err?.message || 'Network error';
			diagReport = null;
		} finally {
			diagLoading = false;
		}
	}

	async function copyDiagnosticsJson() {
		const payload = {
			health: data.diagnosticsHealth,
			searchReport: diagReport,
			streamCheck: (form as any)?.streamCheck ?? null
		};
		try {
			await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
			copiedDiag = true;
			setTimeout(() => (copiedDiag = false), 2000);
		} catch {
			// ignore clipboard errors
		}
	}
</script>

<svelte:head>
	<title>Admin Center — Villu Online</title>
</svelte:head>

<div class="space-y-7 sm:space-y-8 animate-in fade-in duration-200">
	<!-- Admin Header -->
	<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-parchment/[0.07] pb-6">
		<div class="flex items-center gap-3.5">
			<div class="w-12 h-12 rounded-2xl bg-gradient-to-br from-brass/25 to-terracotta/25 border border-brass/30 flex items-center justify-center shadow-lg text-brass shrink-0">
				<Shield class="w-6 h-6" />
			</div>
			<div>
				<h1 class="font-display text-2xl sm:text-3xl font-semibold text-parchment flex items-center flex-wrap gap-2">
					Admin Center
					<span class="font-sans text-[11px] px-2.5 py-0.5 rounded-full bg-brass/15 text-brass font-semibold border border-brass/30">
						Superadmin
					</span>
				</h1>
				<p class="text-xs sm:text-sm text-sand mt-0.5">
					Access control, security auditing, stream config & Developer's Choice
				</p>
			</div>
		</div>

		{#if activeTab === 'users'}
			<button
				type="button"
				class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brass hover:bg-brass-bright text-obsidian font-bold text-xs transition-colors shadow-lg shadow-brass/20 active:scale-95 cursor-pointer self-start sm:self-auto"
				onclick={() => (isCreateModalOpen = true)}
			>
				<Plus class="w-4 h-4" />
				Add User
			</button>
		{/if}
	</div>

	<!-- Alert Messages -->
	{#if form?.error}
		<div class="p-4 rounded-2xl bg-kumkum/12 border border-kumkum/30 text-kumkum-bright text-xs flex items-center gap-3">
			<AlertCircle class="w-4 h-4 shrink-0" />
			<span>{form.error}</span>
		</div>
	{/if}
	{#if form?.success && form?.message}
		<div class="p-4 rounded-2xl bg-leaf/12 border border-leaf/30 text-leaf text-xs flex items-center gap-3">
			<CheckCircle2 class="w-4 h-4 shrink-0" />
			<span>{form.message}</span>
		</div>
	{/if}

	<!-- Navigation Tabs (scrollable on Android) -->
	<div class="flex rounded-2xl bg-kudam p-1 border border-parchment/[0.07] overflow-x-auto no-scrollbar gap-1 w-full sm:w-fit">
		<button
			type="button"
			class="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap {activeTab === 'users'
				? 'bg-brass/[0.16] text-brass-bright shadow-sm'
				: 'text-sand hover:text-parchment'}"
			onclick={() => (activeTab = 'users')}
		>
			<Users class="w-3.5 h-3.5" />
			Users ({data.users.length})
		</button>
		<button
			type="button"
			class="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap {activeTab === 'logs'
				? 'bg-brass/[0.16] text-brass-bright shadow-sm'
				: 'text-sand hover:text-parchment'}"
			onclick={() => (activeTab = 'logs')}
		>
			<FileText class="w-3.5 h-3.5" />
			Audit Logs ({data.auditLogs.length})
		</button>
		<button
			type="button"
			class="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap {activeTab === 'sessions'
				? 'bg-brass/[0.16] text-brass-bright shadow-sm'
				: 'text-sand hover:text-parchment'}"
			onclick={() => (activeTab = 'sessions')}
		>
			<Laptop class="w-3.5 h-3.5" />
			Sessions ({data.activeSessions.length})
		</button>
		<button
			type="button"
			class="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap {activeTab === 'history'
				? 'bg-brass/[0.16] text-brass-bright shadow-sm'
				: 'text-sand hover:text-parchment'}"
			onclick={() => (activeTab = 'history')}
		>
			<Music class="w-3.5 h-3.5" />
			Stream Logs
		</button>
		<button
			type="button"
			class="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap {activeTab === 'settings'
				? 'bg-brass/[0.16] text-brass-bright shadow-sm'
				: 'text-sand hover:text-parchment'}"
			onclick={() => (activeTab = 'settings')}
		>
			<Sliders class="w-3.5 h-3.5" />
			Settings
			{#if data.hasCustomCookie}
				<span class="w-1.5 h-1.5 rounded-full bg-leaf animate-pulse"></span>
			{/if}
		</button>
		<button
			type="button"
			class="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap {activeTab === 'diagnostics'
				? 'bg-brass/[0.16] text-brass-bright shadow-sm'
				: 'text-sand hover:text-parchment'}"
			onclick={() => (activeTab = 'diagnostics')}
		>
			<Activity class="w-3.5 h-3.5" />
			Diagnostics
		</button>
	</div>

	<!-- TAB 1: USERS -->
	{#if activeTab === 'users'}
		<div class="rounded-2xl border border-parchment/[0.07] bg-stage/70 overflow-hidden shadow-xl">
			<div class="overflow-x-auto">
				<table class="w-full text-left text-xs min-w-[680px]">
					<thead class="bg-parchment/[0.025] border-b border-parchment/[0.06] text-ash uppercase tracking-[0.14em] text-[10px]">
						<tr>
							<th class="px-5 py-3.5 font-semibold">User</th>
							<th class="px-5 py-3.5 font-semibold">Role</th>
							<th class="px-5 py-3.5 font-semibold">Status</th>
							<th class="px-5 py-3.5 font-semibold">Active Sessions</th>
							<th class="px-5 py-3.5 font-semibold">Created</th>
							<th class="px-5 py-3.5 font-semibold text-right">Actions</th>
						</tr>
					</thead>
					<tbody class="divide-y divide-parchment/[0.05] text-parchment/90">
						{#each data.users as u}
							<tr class="hover:bg-parchment/[0.025] transition-colors">
								<td class="px-5 py-4">
									<div class="flex items-center gap-3">
										<div class="w-8 h-8 rounded-full bg-brass/15 text-brass border border-brass/30 flex items-center justify-center font-bold text-xs uppercase shrink-0">
											{(u.name || u.username || 'U').slice(0, 1)}
										</div>
										<div>
											<p class="font-semibold text-parchment">{u.name || u.username}</p>
											<p class="text-[11px] text-ash">@{u.username} • {u.email || 'No email'}</p>
										</div>
									</div>
								</td>
								<td class="px-5 py-4">
									<span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold {u.role === 'admin'
										? 'bg-brass/15 text-brass border border-brass/30'
										: 'bg-kudam text-sand'}">
										{u.role}
									</span>
								</td>
								<td class="px-5 py-4">
									{#if u.isActive}
										<span class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-leaf/12 text-leaf border border-leaf/25">
											<span class="w-1.5 h-1.5 rounded-full bg-leaf animate-pulse"></span>
											Active
										</span>
									{:else}
										<span class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-kumkum/12 text-kumkum-bright border border-kumkum/25">
											<span class="w-1.5 h-1.5 rounded-full bg-kumkum"></span>
											Disabled
										</span>
									{/if}
								</td>
								<td class="px-5 py-4 font-mono tabular-nums text-[11px] text-sand">
									{u.sessionCount} active
								</td>
								<td class="px-5 py-4 text-ash text-[11px]">
									{formatDate(u.createdAt)}
								</td>
								<td class="px-5 py-4 text-right">
									<div class="flex items-center justify-end gap-2">
										{#if u.id !== data.currentUserId}
											<form method="POST" action="?/toggleAccess" use:enhance>
												<input type="hidden" name="userId" value={u.id} />
												<input type="hidden" name="isActive" value={u.isActive ? '0' : '1'} />
												<button
													type="submit"
													class="p-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer {u.isActive
														? 'border-kumkum/30 text-kumkum-bright hover:bg-kumkum/12'
														: 'border-leaf/30 text-leaf hover:bg-leaf/12'}"
													title={u.isActive ? 'Disable User Access' : 'Enable User Access'}
												>
													{#if u.isActive}
														<UserX class="w-3.5 h-3.5" />
													{:else}
														<UserCheck class="w-3.5 h-3.5" />
													{/if}
												</button>
											</form>

											<form method="POST" action="?/changeRole" use:enhance>
												<input type="hidden" name="userId" value={u.id} />
												<input type="hidden" name="role" value={u.role === 'admin' ? 'user' : 'admin'} />
												<button
													type="submit"
													class="px-2.5 py-1 rounded-lg border border-parchment/10 text-[11px] text-sand hover:text-parchment hover:bg-parchment/[0.05] transition-colors cursor-pointer"
													title="Toggle Admin Role"
												>
													{u.role === 'admin' ? 'Make User' : 'Make Admin'}
												</button>
											</form>

											<form method="POST" action="?/deleteUser" use:enhance onsubmit={(e) => !confirm(`Delete user @${u.username}? This removes all their library data permanently.`) && e.preventDefault()}>
												<input type="hidden" name="userId" value={u.id} />
												<button
													type="submit"
													class="p-1.5 rounded-lg border border-parchment/10 text-ash hover:text-kumkum-bright hover:border-kumkum/30 hover:bg-kumkum/12 transition-colors cursor-pointer"
													title="Delete User Account"
												>
													<Trash2 class="w-3.5 h-3.5" />
												</button>
											</form>
										{:else}
											<span class="text-[10px] text-ash italic px-2">You (Current Admin)</span>
										{/if}
									</div>
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</div>
	{/if}

	<!-- TAB 2: AUDIT LOGS -->
	{#if activeTab === 'logs'}
		<div class="rounded-2xl border border-parchment/[0.07] bg-stage/70 overflow-hidden shadow-xl">
			<div class="p-4 border-b border-parchment/[0.06] flex items-center justify-between">
				<h3 class="text-sm font-semibold text-parchment flex items-center gap-2">
					<FileText class="w-4 h-4 text-brass" />
					Security & System Audit Log
				</h3>
				<span class="text-xs text-ash">Last 50 events</span>
			</div>
			{#if data.auditLogs.length === 0}
				<div class="p-8 text-center text-ash text-xs">No audit logs recorded yet.</div>
			{:else}
				<div class="overflow-x-auto">
					<table class="w-full text-left text-xs min-w-[640px]">
						<thead class="bg-parchment/[0.025] border-b border-parchment/[0.06] text-ash uppercase tracking-[0.14em] text-[10px]">
							<tr>
								<th class="px-5 py-3 font-semibold">Timestamp</th>
								<th class="px-5 py-3 font-semibold">Action</th>
								<th class="px-5 py-3 font-semibold">Initiated By</th>
								<th class="px-5 py-3 font-semibold">Details</th>
							</tr>
						</thead>
						<tbody class="divide-y divide-parchment/[0.05] text-parchment/90 font-mono text-[11px]">
							{#each data.auditLogs as log}
								<tr class="hover:bg-parchment/[0.025] transition-colors">
									<td class="px-5 py-3 text-ash whitespace-nowrap">{formatDate(log.createdAt)}</td>
									<td class="px-5 py-3">
										<span class="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold {log.action.includes('DISABLE') || log.action.includes('DELETE') || log.action.includes('CLEAR')
											? 'bg-kumkum/15 text-kumkum-bright'
											: log.action.includes('CREATE') || log.action.includes('ENABLE') || log.action.includes('SET_DEV')
												? 'bg-leaf/15 text-leaf'
												: 'bg-brass/15 text-brass'}">
											{log.action}
										</span>
									</td>
									<td class="px-5 py-3 text-parchment">{log.username || log.userId || 'System'}</td>
									<td class="px-5 py-3 text-sand font-sans text-xs">{log.details || '—'}</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			{/if}
		</div>
	{/if}

	<!-- TAB 3: ACTIVE SESSIONS -->
	{#if activeTab === 'sessions'}
		<div class="rounded-2xl border border-parchment/[0.07] bg-stage/70 overflow-hidden shadow-xl">
			<div class="p-4 border-b border-parchment/[0.06] flex items-center justify-between">
				<h3 class="text-sm font-semibold text-parchment flex items-center gap-2">
					<Laptop class="w-4 h-4 text-brass" />
					Active Device Sessions
				</h3>
				<span class="text-xs text-ash">Live sessions in D1</span>
			</div>
			{#if data.activeSessions.length === 0}
				<div class="p-8 text-center text-ash text-xs">No active sessions found.</div>
			{:else}
				<div class="overflow-x-auto">
					<table class="w-full text-left text-xs min-w-[640px]">
						<thead class="bg-parchment/[0.025] border-b border-parchment/[0.06] text-ash uppercase tracking-[0.14em] text-[10px]">
							<tr>
								<th class="px-5 py-3 font-semibold">User</th>
								<th class="px-5 py-3 font-semibold">Client / Device</th>
								<th class="px-5 py-3 font-semibold">Logged In</th>
								<th class="px-5 py-3 font-semibold">Expires</th>
								<th class="px-5 py-3 font-semibold text-right">Action</th>
							</tr>
						</thead>
						<tbody class="divide-y divide-parchment/[0.05] text-parchment/90">
							{#each data.activeSessions as s}
								<tr class="hover:bg-parchment/[0.025] transition-colors">
									<td class="px-5 py-3.5">
										<div class="flex items-center gap-2">
											<span class="font-semibold text-parchment">@{s.username}</span>
											{#if s.isCurrent}
												<span class="px-1.5 py-0.5 rounded text-[9px] font-bold bg-brass/15 text-brass border border-brass/30">
													Current
												</span>
											{/if}
										</div>
									</td>
									<td class="px-5 py-3.5 text-sand text-xs max-w-xs truncate" title={s.userAgent || 'Unknown'}>
										{s.userAgent || 'Unknown Device'}
									</td>
									<td class="px-5 py-3.5 text-ash text-[11px] whitespace-nowrap">{formatTimeAgo(s.createdAt)}</td>
									<td class="px-5 py-3.5 text-ash text-[11px] whitespace-nowrap">{formatDate(s.expiresAt)}</td>
									<td class="px-5 py-3.5 text-right">
										{#if !s.isCurrent}
											<form method="POST" action="?/revokeSession" use:enhance>
												<input type="hidden" name="sessionId" value={s.id} />
												<button
													type="submit"
													class="px-2.5 py-1 rounded-lg border border-kumkum/30 text-kumkum-bright hover:bg-kumkum/12 text-xs transition-colors cursor-pointer"
												>
													Revoke
												</button>
											</form>
										{:else}
											<span class="text-[10px] text-ash italic">This Device</span>
										{/if}
									</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			{/if}
		</div>
	{/if}

	<!-- TAB 4: LISTENING LOGS -->
	{#if activeTab === 'history'}
		<div class="rounded-2xl border border-parchment/[0.07] bg-stage/70 overflow-hidden shadow-xl">
			<div class="p-4 border-b border-parchment/[0.06] flex items-center justify-between">
				<h3 class="text-sm font-semibold text-parchment flex items-center gap-2">
					<Radio class="w-4 h-4 text-brass" />
					Global Stream Activity Feed
				</h3>
				<span class="text-xs text-ash">Recent stream events</span>
			</div>
			{#if data.listeningLogs.length === 0}
				<div class="p-8 text-center text-ash text-xs">No recent playback events recorded in D1 history.</div>
			{:else}
				<div class="overflow-x-auto">
					<table class="w-full text-left text-xs min-w-[540px]">
						<thead class="bg-parchment/[0.025] border-b border-parchment/[0.06] text-ash uppercase tracking-[0.14em] text-[10px]">
							<tr>
								<th class="px-5 py-3 font-semibold">Track</th>
								<th class="px-5 py-3 font-semibold">Listener</th>
								<th class="px-5 py-3 font-semibold">Played At</th>
							</tr>
						</thead>
						<tbody class="divide-y divide-parchment/[0.05] text-parchment/90">
							{#each data.listeningLogs as item}
								<tr class="hover:bg-parchment/[0.025] transition-colors">
									<td class="px-5 py-3">
										<div class="flex items-center gap-3">
											{#if item.thumbnail}
												<img src={item.thumbnail} alt="" class="w-9 h-9 rounded-lg object-cover bg-kudam" />
											{/if}
											<div class="min-w-0">
												<p class="font-semibold text-parchment truncate max-w-sm">{item.title}</p>
												<p class="text-[11px] text-sand truncate">{item.artist || 'Unknown'}</p>
											</div>
										</div>
									</td>
									<td class="px-5 py-3 text-brass font-semibold">@{item.username}</td>
									<td class="px-5 py-3 text-ash text-[11px] whitespace-nowrap">
										{formatDate(item.playedAt)} ({formatTimeAgo(item.playedAt)})
									</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			{/if}
		</div>
	{/if}

	<!-- TAB 5: SETTINGS (Developer's Choice + Stream Cookie + Background Audio Guide) -->
	{#if activeTab === 'settings'}
		<div class="space-y-6">
			<!-- Developer's Choice Spotlight Management -->
			<div class="rounded-3xl border border-brass/25 bg-stage/75 p-5 sm:p-7 backdrop-blur-md shadow-xl space-y-4">
				<div class="flex items-center justify-between gap-3">
					<div>
						<h3 class="font-display text-lg font-semibold text-parchment flex items-center gap-2">
							<Sparkles class="w-4.5 h-4.5 text-brass" />
							Developer's Choice (Home Spotlight)
						</h3>
						<p class="text-xs text-sand mt-0.5">
							Choose any song from Home, Search, or Library via <span class="text-brass font-semibold">⋮ → Set as Dev's Choice</span>.
						</p>
					</div>
					{#if devChoiceStore.choice}
						<button
							type="button"
							onclick={() => devChoiceStore.clearChoice()}
							class="px-3.5 py-2 rounded-xl text-xs font-semibold bg-kumkum/12 hover:bg-kumkum/20 text-kumkum-bright border border-kumkum/25 transition-colors shrink-0"
						>
							Clear Pick
						</button>
					{/if}
				</div>

				{#if devChoiceStore.choice}
					<div class="flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-2xl bg-kudam/80 border border-parchment/[0.08]">
						<img
							src={devChoiceStore.choice.track.thumbnail}
							alt={devChoiceStore.choice.track.title}
							class="w-16 h-16 rounded-xl object-cover shrink-0 ring-1 ring-brass/30"
						/>
						<div class="flex-1 min-w-0">
							<p class="text-sm font-semibold text-parchment truncate">{devChoiceStore.choice.track.title}</p>
							<p class="text-xs text-sand truncate">{devChoiceStore.choice.track.artist}</p>
							<p class="text-[11px] text-ash mt-1">Picked by {devChoiceStore.choice.pickedBy}</p>
						</div>
					</div>

					<form onsubmit={handleSaveDevNote} class="flex flex-col sm:flex-row gap-2">
						<input
							type="text"
							bind:value={devNoteDraft}
							maxlength="160"
							placeholder="Short note shown on Home card (optional)..."
							class="flex-1 bg-obsidian border border-parchment/10 rounded-xl px-3.5 py-2.5 text-xs text-parchment placeholder-ash focus:outline-none focus:border-brass/60"
						/>
						<button
							type="submit"
							class="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-brass hover:bg-brass-bright text-obsidian text-xs font-bold transition-colors shrink-0"
						>
							<Check class="w-3.5 h-3.5" />
							Save Note
						</button>
					</form>
				{:else}
					<p class="text-xs text-ash italic">No song is currently pinned as Developer's Choice.</p>
				{/if}
			</div>

			<!-- Stream Extraction Mode -->
			<div class="rounded-3xl border border-parchment/[0.08] bg-stage/75 p-5 sm:p-7 backdrop-blur-md shadow-xl">
				<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
					<div class="space-y-1">
						<div class="flex items-center flex-wrap gap-2">
							<h3 class="font-display text-lg font-semibold text-parchment">Stream Extraction Mode</h3>
							{#if data.hasCustomCookie}
								<span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-leaf/12 text-leaf border border-leaf/25">
									<span class="w-1.5 h-1.5 rounded-full bg-leaf animate-pulse"></span>
									Pure Audio Stream Active
								</span>
							{:else}
								<span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-brass/12 text-brass border border-brass/25">
									YouTube IFrame Core Active
								</span>
							{/if}
						</div>
						<p class="text-xs text-sand max-w-2xl leading-relaxed">
							{#if data.hasCustomCookie}
								A YouTube streaming cookie is configured in D1. Cloudflare Workers directly resolves pure AAC (<code class="text-brass">itag 140</code>) and Opus (<code class="text-brass">itag 251</code>) audio streams.
							{:else}
								No custom cookie is configured. The app plays via the embedded YouTube IFrame engine.
							{/if}
						</p>
					</div>
					{#if data.hasCustomCookie}
						<form method="POST" action="?/clearStreamCookie" use:enhance>
							<button
								type="submit"
								class="px-4 py-2 rounded-xl text-xs font-semibold bg-kumkum/12 hover:bg-kumkum/20 text-kumkum-bright border border-kumkum/25 transition-all cursor-pointer"
							>
								Clear Cookie
							</button>
						</form>
					{/if}
				</div>

				{#if data.cookiePreview}
					<div class="mt-4 pt-4 border-t border-parchment/[0.06] flex items-center flex-wrap gap-2 text-xs text-ash font-mono">
						<span>Active Cookie:</span>
						<span class="text-sand bg-parchment/[0.05] px-2 py-0.5 rounded">{data.cookiePreview}</span>
					</div>
				{/if}
			</div>

			<!-- Cookie Configuration Form -->
			<div class="rounded-3xl border border-parchment/[0.08] bg-stage/75 p-5 sm:p-7 backdrop-blur-md shadow-xl space-y-4">
				<div>
					<h4 class="text-sm font-bold text-parchment flex items-center gap-2">
						<KeyRound class="w-4 h-4 text-brass" />
						Configure YouTube Streaming Cookie
					</h4>
					<p class="text-xs text-sand mt-1">
						Paste a YouTube cookie string (from a burner Google account) to enable pure audio stream extraction through Cloudflare Workers.
					</p>
				</div>

				<form method="POST" action="?/updateStreamCookie" use:enhance class="space-y-4">
					<textarea
						name="cookie"
						rows="3"
						placeholder="VISITOR_INFO1_LIVE=...; SAPISID=...; __Secure-3PSID=...; (or exported Netscape cookies string)"
						class="w-full bg-obsidian border border-parchment/10 rounded-2xl p-4 text-xs font-mono text-parchment placeholder-ash focus:outline-none focus:border-brass/60 focus:ring-2 focus:ring-brass/15 transition-all resize-y"
						required
					></textarea>
					<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
						<span class="text-[11px] text-ash">
							Stored securely in D1 <code class="text-sand">system_settings</code>.
						</span>
						<button
							type="submit"
							class="px-5 py-2.5 rounded-xl text-xs font-bold bg-brass hover:bg-brass-bright text-obsidian shadow-lg shadow-brass/20 transition-all cursor-pointer self-start sm:self-auto"
						>
							Save Streaming Cookie
						</button>
					</div>
				</form>
			</div>

			<!-- Mobile Background Guide -->
			<div class="rounded-3xl border border-parchment/[0.08] bg-stage/75 p-5 sm:p-7 backdrop-blur-md shadow-xl space-y-5">
				<div class="flex items-center gap-3">
					<div class="w-9 h-9 rounded-xl bg-brass/15 text-brass border border-brass/25 flex items-center justify-center shrink-0">
						<Smartphone class="w-5 h-5" />
					</div>
					<div>
						<h4 class="text-sm font-bold text-parchment">How Mobile Background Audio Works</h4>
						<p class="text-xs text-sand">Android tips, permissions, and built-in workarounds</p>
					</div>
				</div>

				<div class="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs">
					<div class="p-4 rounded-2xl bg-kudam/60 border border-parchment/[0.06] space-y-1.5">
						<div class="flex items-center gap-2 text-brass font-bold">
							<Lock class="w-4 h-4 shrink-0" />
							1. Lock Screen & Earbud Resume
						</div>
						<p class="text-sand leading-relaxed">
							Villu keeps the Lock Screen widget active with artwork and controls. Tap Play or press your Bluetooth earbud button to resume with the screen off.
						</p>
					</div>

					<div class="p-4 rounded-2xl bg-kudam/60 border border-parchment/[0.06] space-y-1.5">
						<div class="flex items-center gap-2 text-brass font-bold">
							<Shield class="w-4 h-4 shrink-0" />
							2. Android Unrestricted Battery
						</div>
						<p class="text-sand leading-relaxed">
							Long-press your browser icon → App info → Battery → select <strong>Unrestricted</strong> so Android doesn't sleep background audio.
						</p>
					</div>

					<div class="p-4 rounded-2xl bg-kudam/60 border border-parchment/[0.06] space-y-1.5">
						<div class="flex items-center gap-2 text-brass font-bold">
							<Radio class="w-4 h-4 shrink-0" />
							3. Brave Browser & Firefox
						</div>
						<p class="text-sand leading-relaxed">
							In Brave, enable <em>Settings → Background Play</em> for zero-pause screen-off playback. In Firefox Android, add <em>Video Background Play Fix</em>.
						</p>
					</div>

					<div class="p-4 rounded-2xl bg-kudam/60 border border-parchment/[0.06] space-y-1.5">
						<div class="flex items-center gap-2 text-leaf font-bold">
							<Sparkles class="w-4 h-4 shrink-0" />
							4. Pure Audio via Admin Cookie
						</div>
						<p class="text-sand leading-relaxed">
							With a streaming cookie saved above, Villu serves native <code class="text-leaf">audio/mp4</code> streams that keep playing uninterrupted on lock.
						</p>
					</div>
				</div>
			</div>
		</div>
	{/if}

	<!-- TAB 6: DEVELOPER DIAGNOSTICS -->
	{#if activeTab === 'diagnostics'}
		<div class="space-y-6">
			<!-- Top Summary & Copy JSON -->
			<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
				<div>
					<h3 class="font-display text-lg font-semibold text-parchment flex items-center gap-2">
						<Activity class="w-4.5 h-4.5 text-brass" />
						Developer Diagnostics
					</h3>
					<p class="text-xs text-sand mt-0.5">
						Live edge search probes, stream candidate checks, and D1/KV health (no secrets exposed).
					</p>
				</div>
				<button
					type="button"
					onclick={copyDiagnosticsJson}
					class="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-kudam hover:bg-kudam-hover border border-parchment/10 text-xs font-semibold text-parchment transition-colors self-start sm:self-auto"
				>
					{#if copiedDiag}
						<Check class="w-3.5 h-3.5 text-leaf" />
						Copied JSON
					{:else}
						<Copy class="w-3.5 h-3.5 text-brass" />
						Copy Report JSON
					{/if}
				</button>
			</div>

			<!-- 1. Search Tier Live Probe -->
			<div class="rounded-3xl border border-brass/25 bg-stage/75 p-5 sm:p-6 shadow-xl space-y-4">
				<div>
					<h4 class="text-sm font-bold text-parchment flex items-center gap-2">
						<Search class="w-4 h-4 text-brass" />
						Search Tier Probe (Bypasses Cache)
					</h4>
					<p class="text-xs text-sand mt-0.5">
						Runs each YouTube search tier from Cloudflare's edge and reports exact HTTP status, bytes, and parsed tracks.
					</p>
				</div>

				<form onsubmit={runSearchDiag} class="flex flex-col sm:flex-row gap-2">
					<input
						type="text"
						bind:value={diagQuery}
						placeholder="Test search query (e.g. Ilaiyaraaja)..."
						class="flex-1 bg-obsidian border border-parchment/10 rounded-xl px-3.5 py-2.5 text-xs text-parchment placeholder-ash focus:outline-none focus:border-brass/60"
					/>
					<button
						type="submit"
						disabled={diagLoading || !diagQuery.trim()}
						class="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-brass hover:bg-brass-bright text-obsidian text-xs font-bold transition-colors disabled:opacity-50 shrink-0"
					>
						{#if diagLoading}
							<Loader2 class="w-3.5 h-3.5 animate-spin" />
							Probing...
						{:else}
							Run Search Check
						{/if}
					</button>
				</form>

				{#if diagError}
					<div class="p-3 rounded-xl bg-kumkum/12 border border-kumkum/30 text-kumkum-bright text-xs font-mono break-all">
						{diagError}
					</div>
				{/if}

				{#if diagReport}
					<div class="flex flex-wrap gap-2 text-[11px] font-mono tabular-nums">
						<span class="px-2.5 py-1 rounded-full bg-kudam border border-parchment/10 text-parchment">
							Tracks: <strong class="text-brass">{diagReport.count}</strong>
						</span>
						<span class="px-2.5 py-1 rounded-full bg-kudam border border-parchment/10 text-parchment">
							Cookie: <strong class={diagReport.hasCookie ? 'text-leaf' : 'text-sand'}>{diagReport.hasCookie ? 'present' : 'default consent'}</strong>
						</span>
						<span class="px-2.5 py-1 rounded-full bg-kudam border border-parchment/10 text-parchment">
							All errored: <strong class={diagReport.allTiersErrored ? 'text-kumkum-bright' : 'text-leaf'}>{diagReport.allTiersErrored ? 'yes' : 'no'}</strong>
						</span>
					</div>

					<div class="overflow-x-auto rounded-2xl border border-parchment/[0.07]">
						<table class="w-full text-left text-xs min-w-[520px]">
							<thead class="bg-parchment/[0.03] border-b border-parchment/[0.06] text-ash uppercase tracking-[0.12em] text-[10px]">
								<tr>
									<th class="px-4 py-2.5 font-semibold">Tier</th>
									<th class="px-4 py-2.5 font-semibold">HTTP</th>
									<th class="px-4 py-2.5 font-semibold">Size</th>
									<th class="px-4 py-2.5 font-semibold">Parsed</th>
									<th class="px-4 py-2.5 font-semibold">Note</th>
								</tr>
							</thead>
							<tbody class="divide-y divide-parchment/[0.05] font-mono text-[11px]">
								{#each diagReport.diagnostics as d}
									<tr>
										<td class="px-4 py-2.5 text-parchment font-semibold">{d.tier}</td>
										<td class="px-4 py-2.5">
											<span class="px-2 py-0.5 rounded-full text-[10px] font-bold {d.ok && d.status === 200
												? 'bg-leaf/15 text-leaf'
												: 'bg-kumkum/15 text-kumkum-bright'}">
												{d.status ?? 'ERR'}
											</span>
										</td>
										<td class="px-4 py-2.5 text-sand tabular-nums">{(d.bytes / 1024).toFixed(1)} KB</td>
										<td class="px-4 py-2.5 tabular-nums {d.parsed > 0 ? 'text-brass-bright font-bold' : 'text-ash'}">{d.parsed}</td>
										<td class="px-4 py-2.5 text-sand break-all">{d.note || '—'}</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>

					{#if diagReport.sample}
						<div class="flex items-center gap-3 p-3 rounded-2xl bg-kudam/70 border border-parchment/[0.07]">
							<img src={diagReport.sample.thumbnail} alt={diagReport.sample.title} class="w-12 h-12 rounded-xl object-cover shrink-0" />
							<div class="min-w-0">
								<p class="text-[10px] uppercase tracking-wider text-brass font-semibold">First Match</p>
								<p class="text-xs font-semibold text-parchment truncate">{diagReport.sample.title}</p>
								<p class="text-[11px] text-sand truncate">{diagReport.sample.artist} • <span class="font-mono">{diagReport.sample.videoId}</span></p>
							</div>
						</div>
					{/if}
				{/if}
			</div>

			<!-- 2. Stream Resolver Probe -->
			<div class="rounded-3xl border border-parchment/[0.08] bg-stage/75 p-5 sm:p-6 shadow-xl space-y-4">
				<div>
					<h4 class="text-sm font-bold text-parchment flex items-center gap-2">
						<Radio class="w-4 h-4 text-brass" />
						Stream Resolver Check
					</h4>
					<p class="text-xs text-sand mt-0.5">
						Checks how many playable audio candidates resolve for a video ID (signed URLs are never returned).
					</p>
				</div>

				<form method="POST" action="?/checkStream" use:enhance class="flex flex-col sm:flex-row gap-2">
					<input
						type="text"
						name="videoId"
						bind:value={diagStreamId}
						placeholder="11-char videoId (e.g. BePN-RC56a8)"
						class="flex-1 bg-obsidian border border-parchment/10 rounded-xl px-3.5 py-2.5 text-xs font-mono text-parchment placeholder-ash focus:outline-none focus:border-brass/60"
					/>
					<button
						type="submit"
						class="px-4 py-2.5 rounded-xl bg-parchment/[0.08] hover:bg-brass/20 border border-parchment/10 hover:border-brass/30 text-parchment hover:text-brass-bright text-xs font-semibold transition-colors shrink-0"
					>
						Check Stream
					</button>
				</form>

				{#if (form as any)?.streamCheck}
					{@const sc = (form as any).streamCheck}
					<div class="space-y-2">
						<p class="text-xs text-sand">
							<span class="font-mono text-brass">{sc.videoId}</span>: <strong class="text-parchment">{sc.count}</strong> candidate(s)
						</p>
						{#if sc.candidates.length > 0}
							<div class="flex flex-wrap gap-2">
								{#each sc.candidates as c}
									<span class="px-2.5 py-1 rounded-xl bg-kudam border border-parchment/[0.08] text-[11px] font-mono text-parchment">
										itag {c.itag ?? '?'} • {c.codec} • {Math.round(c.bitrate / 1000)}kbps
									</span>
								{/each}
							</div>
						{/if}
					</div>
				{/if}
			</div>

			<!-- 3. Bindings, D1 & KV Health -->
			<div class="rounded-3xl border border-parchment/[0.08] bg-stage/75 p-5 sm:p-6 shadow-xl space-y-4">
				<div class="flex items-center justify-between flex-wrap gap-2">
					<h4 class="text-sm font-bold text-parchment flex items-center gap-2">
						<Database class="w-4 h-4 text-brass" />
						Bindings & Storage Health
					</h4>
					<span class="text-[10px] font-mono text-ash">Checked {data.diagnosticsHealth.checkedAt}</span>
				</div>

				<div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
					<div class="p-3.5 rounded-2xl bg-kudam/70 border border-parchment/[0.06]">
						<p class="text-[10px] uppercase tracking-wider text-ash">D1 Database</p>
						<p class="font-semibold mt-1 {data.diagnosticsHealth.dbBound ? 'text-leaf' : 'text-kumkum-bright'}">
							{data.diagnosticsHealth.dbBound ? 'Connected' : 'Missing'}
						</p>
					</div>
					<div class="p-3.5 rounded-2xl bg-kudam/70 border border-parchment/[0.06]">
						<p class="text-[10px] uppercase tracking-wider text-ash">KV Cache</p>
						<p class="font-semibold mt-1 {data.diagnosticsHealth.kvOk ? 'text-leaf' : 'text-kumkum-bright'}">
							{data.diagnosticsHealth.kvOk ? `OK (${data.diagnosticsHealth.kvCounts.total} keys)` : data.diagnosticsHealth.kvBound ? 'Error' : 'Missing'}
						</p>
					</div>
					<div class="p-3.5 rounded-2xl bg-kudam/70 border border-parchment/[0.06]">
						<p class="text-[10px] uppercase tracking-wider text-ash">YT Cookie Source</p>
						<p class="font-semibold mt-1 uppercase font-mono text-brass">
							{data.diagnosticsHealth.cookieSource}
						</p>
					</div>
					<div class="p-3.5 rounded-2xl bg-kudam/70 border border-parchment/[0.06]">
						<p class="text-[10px] uppercase tracking-wider text-ash">Dev's Choice</p>
						<p class="font-semibold mt-1 {data.diagnosticsHealth.hasDevChoice ? 'text-brass-bright' : 'text-sand'}">
							{data.diagnosticsHealth.hasDevChoice ? 'Set' : 'Not set'}
						</p>
					</div>
				</div>

				<div class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
					<div class="p-4 rounded-2xl bg-obsidian/60 border border-parchment/[0.06] space-y-2">
						<p class="text-[10px] uppercase tracking-[0.14em] text-ash font-semibold">D1 Row Counts</p>
						<div class="grid grid-cols-2 gap-y-1.5 font-mono text-[11px]">
							{#each Object.entries(data.diagnosticsHealth.dbCounts) as [tbl, cnt]}
								<span class="text-sand">{tbl}</span>
								<span class="text-right tabular-nums {cnt >= 0 ? 'text-parchment' : 'text-kumkum-bright'}">{cnt >= 0 ? cnt : 'ERR'}</span>
							{/each}
						</div>
					</div>
					<div class="p-4 rounded-2xl bg-obsidian/60 border border-parchment/[0.06] space-y-2">
						<p class="text-[10px] uppercase tracking-[0.14em] text-ash font-semibold">KV Key Prefixes (first 100)</p>
						<div class="grid grid-cols-2 gap-y-1.5 font-mono text-[11px]">
							<span class="text-sand">search:*</span>
							<span class="text-right tabular-nums text-parchment">{data.diagnosticsHealth.kvCounts.search}</span>
							<span class="text-sand">radio:*</span>
							<span class="text-right tabular-nums text-parchment">{data.diagnosticsHealth.kvCounts.radio}</span>
							<span class="text-sand">stream:*</span>
							<span class="text-right tabular-nums text-parchment">{data.diagnosticsHealth.kvCounts.stream}</span>
							<span class="text-sand">other</span>
							<span class="text-right tabular-nums text-parchment">{data.diagnosticsHealth.kvCounts.other}</span>
						</div>
					</div>
				</div>
			</div>
		</div>
	{/if}
</div>

<!-- CREATE USER MODAL -->
{#if isCreateModalOpen}
	<div class="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150">
		<div class="w-full max-w-md bg-stage border border-parchment/12 rounded-3xl p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-150">
			<div class="flex items-center justify-between border-b border-parchment/[0.07] pb-4">
				<h3 class="font-display text-lg font-semibold text-parchment flex items-center gap-2">
					<KeyRound class="w-5 h-5 text-brass" />
					Create User Account
				</h3>
				<button
					type="button"
					class="p-1.5 rounded-lg text-sand hover:text-parchment hover:bg-parchment/[0.08]"
					onclick={() => (isCreateModalOpen = false)}
					aria-label="Close modal"
				>
					<XCircle class="w-5 h-5" />
				</button>
			</div>

			<form
				method="POST"
				action="?/createUser"
				use:enhance={() => {
					return async ({ result, update }) => {
						await update();
						if (result.type === 'success') {
							isCreateModalOpen = false;
						}
					};
				}}
				class="space-y-4 text-xs"
			>
				<div class="space-y-1.5">
					<label for="username" class="block font-semibold text-parchment/90">Username *</label>
					<input
						type="text"
						id="username"
						name="username"
						required
						placeholder="e.g. gokul_friend"
						class="w-full bg-obsidian border border-parchment/10 rounded-xl px-3.5 py-2.5 text-parchment placeholder-ash focus:outline-none focus:border-brass/60"
					/>
				</div>

				<div class="space-y-1.5">
					<label for="name" class="block font-semibold text-parchment/90">Display Name</label>
					<input
						type="text"
						id="name"
						name="name"
						placeholder="e.g. Alex"
						class="w-full bg-obsidian border border-parchment/10 rounded-xl px-3.5 py-2.5 text-parchment placeholder-ash focus:outline-none focus:border-brass/60"
					/>
				</div>

				<div class="space-y-1.5">
					<label for="email" class="block font-semibold text-parchment/90">Email (Optional)</label>
					<input
						type="email"
						id="email"
						name="email"
						placeholder="user@example.com"
						class="w-full bg-obsidian border border-parchment/10 rounded-xl px-3.5 py-2.5 text-parchment placeholder-ash focus:outline-none focus:border-brass/60"
					/>
				</div>

				<div class="space-y-1.5">
					<label for="password" class="block font-semibold text-parchment/90">Password (min. 8 characters) *</label>
					<input
						type="password"
						id="password"
						name="password"
						required
						minlength="8"
						placeholder="••••••••"
						class="w-full bg-obsidian border border-parchment/10 rounded-xl px-3.5 py-2.5 text-parchment placeholder-ash focus:outline-none focus:border-brass/60"
					/>
				</div>

				<div class="grid grid-cols-2 gap-3 pt-1">
					<div class="space-y-1.5">
						<label for="role" class="block font-semibold text-parchment/90">Role</label>
						<select
							id="role"
							name="role"
							class="w-full bg-obsidian border border-parchment/10 rounded-xl px-3 py-2 text-parchment focus:outline-none focus:border-brass/60"
						>
							<option value="user">Standard User</option>
							<option value="admin">Administrator</option>
						</select>
					</div>

					<div class="space-y-1.5">
						<label for="isActive" class="block font-semibold text-parchment/90">Initial Access</label>
						<select
							id="isActive"
							name="isActive"
							class="w-full bg-obsidian border border-parchment/10 rounded-xl px-3 py-2 text-parchment focus:outline-none focus:border-brass/60"
						>
							<option value="1">Enabled (Active)</option>
							<option value="0">Disabled (Hold)</option>
						</select>
					</div>
				</div>

				<div class="flex justify-end gap-2 pt-4 border-t border-parchment/[0.07]">
					<button
						type="button"
						class="px-4 py-2 rounded-xl text-sand hover:text-parchment transition-colors"
						onclick={() => (isCreateModalOpen = false)}
					>
						Cancel
					</button>
					<button
						type="submit"
						class="px-5 py-2 rounded-xl bg-brass hover:bg-brass-bright text-obsidian font-bold shadow-lg shadow-brass/20 transition-all cursor-pointer"
					>
						Create Account
					</button>
				</div>
			</form>
		</div>
	</div>
{/if}
