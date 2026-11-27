<script lang="ts">
    import Header from "$lib/components/layout/Header.svelte";

    let { children, data } = $props();
</script>

<div class="w-full min-h-screen p-6 bg-background">
    <Header />
    {@render children()}
</div>
