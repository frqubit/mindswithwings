<script lang="ts">
    interface DoubleClickConfirmProps {
        class?: string;
        text: string;
        content: string;
    }

    const { class: class_, text, content }: DoubleClickConfirmProps = $props();

    let clicked = $state(false);
    let label = $derived(clicked ? "Copied!" : text);

    async function handle_click() {
        clicked = true;
        await navigator.clipboard.writeText(content);
    }

    $effect(() => {
        if (!clicked) return;

        const timer = setTimeout(() => {
            clicked = false;
        }, 2000);

        return () => clearTimeout(timer);
    });
</script>

<button onclick={handle_click} class={class_}>{label}</button>
