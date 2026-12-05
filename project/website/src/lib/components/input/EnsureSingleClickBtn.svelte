<script lang="ts">
    interface EnsureSingleClickBtnProps {
        class?: string;
        text: string;
        onclick: () => void | Promise<void>;
        locked_text?: string;
        disabled?: boolean;
    }

    const {
        onclick,
        class: class_,
        text,
        locked_text,
        disabled,
    }: EnsureSingleClickBtnProps = $props();

    let locked = $state(false);

    async function handle_click() {
        if (locked) {
            console.log("button locked");
            return;
        }

        locked = true;
        try {
            await onclick();
        } catch (e) {
            console.error(e);
        }

        locked = false;
    }
</script>

<button {disabled} onclick={handle_click} class={class_}>
    {locked && locked_text ? locked_text : text}
</button>
