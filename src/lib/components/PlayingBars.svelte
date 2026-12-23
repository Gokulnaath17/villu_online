<script lang="ts">
	interface Props {
		size?: 'sm' | 'md';
		class?: string;
	}

	let { size = 'sm', class: className = '' }: Props = $props();
</script>

<span
	class="inline-flex items-end gap-[2px] {size === 'md' ? 'h-4' : 'h-3.5'} {className}"
	aria-hidden="true"
>
	<span class="eq-bar w-[2.5px] h-full rounded-full bg-brass"></span>
	<span class="eq-bar w-[2.5px] h-full rounded-full bg-brass-bright"></span>
	<span class="eq-bar w-[2.5px] h-full rounded-full bg-kumkum-bright"></span>
</span>
