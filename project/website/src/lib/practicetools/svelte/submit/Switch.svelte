<script lang="ts">
    import type { Component } from "svelte";
    import { DocSubmitMultipleChoice } from "../../document/submit/elements/multiplechoice";
    import MultipleChoice from "./_components/MultipleChoice.svelte";

    export type Variants = DocSubmitMultipleChoice;

    let { el }: { el: Variants } = $props();

    function get_activecomponent<T extends Variants>(
        el_specific: T,
    ): Component<{ el: T }> {
        return MultipleChoice;
    }

    const ActiveComponent = $derived.by(() => {
        return get_activecomponent(el);
    });
</script>

<ActiveComponent {el} />
