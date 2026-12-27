<script lang="ts">
    import type { Component } from "svelte";
    import { DocMathExprEl } from "#lib/practicetools/document/math/elements/expr.ts";
    import Expr from "./_components/Expr.svelte";

    export type Variants = DocMathExprEl;

    let { el }: { el: Variants } = $props();

    function get_activecomponent<T extends Variants>(
        el_specific: T,
    ): Component<{ el: T }> {
        return Expr;
    }

    const ActiveComponent = $derived.by(() => {
        return get_activecomponent(el);
    });
</script>

<ActiveComponent {el} />
