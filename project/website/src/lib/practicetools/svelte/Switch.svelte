<script lang="ts">
    import type { Component } from "svelte";
    import MathSwitch, {
        type Variants as MathVariants,
    } from "./math/Switch.svelte";
    import SubmitSwitch, {
        type Variants as SubmitVariants,
    } from "./submit/Switch.svelte";
    import { DocParagraphEl, DocSubmitField } from "../document/element";
    import Paragraph from "./_components/Paragraph.svelte";
    import { DocMathElement } from "../document/math/element";

    export type Variants = MathVariants | SubmitVariants | DocParagraphEl;

    let { el }: { el: Variants } = $props();

    function get_activecomponent<T extends Variants>(
        el_specific: T,
    ): Component<{ el: any }> {
        if (el_specific instanceof DocSubmitField) {
            return SubmitSwitch;
        }

        if (el_specific instanceof DocMathElement) {
            return MathSwitch;
        }

        return Paragraph;
    }

    const ActiveComponent = $derived.by(() => {
        return get_activecomponent(el);
    });
</script>

<ActiveComponent {el} />
