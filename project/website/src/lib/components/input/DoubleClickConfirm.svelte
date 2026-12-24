<script lang="ts">
    import type { Snippet } from "svelte";

    interface DoubleClickConfirmProps {
        class?: string;
        text: string;
        onclick: () => void | Promise<void>;
        clicks?: number;
        disabled?: boolean;
    }

    const {
        onclick,
        class: class_,
        text,
        disabled = false,
        clicks = 2,
    }: DoubleClickConfirmProps = $props();

    let clicked = $state(0);
    let label = $derived(
        clicked
            ? clicks == 2
                ? "You sure?"
                : `You ${" sure".repeat(clicked)}?${clicked + 1 == clicks ? " (Final ask)" : ""}`
            : text,
    );

    async function handle_click() {
        clicked++;

        if (clicked == clicks) {
            clicked = 0;
            await onclick();
        }
    }
</script>

<button {disabled} onclick={handle_click} class={class_}>
    {label}
</button>
