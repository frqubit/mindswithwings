<script lang="ts">
    import type { Component } from "svelte";
    import { DocMathExprEl } from "#lib/practicetools/document/math/elements/expr.ts";
    import Expr from "./_components/Expr.svelte";
    import type { DocMathEquationEl } from "#lib/practicetools/document/math/elements/equation.ts";
    import Equation from "./_components/Equation.svelte";

    export type Variants = DocMathExprEl | DocMathEquationEl;

    let { el }: { el: Variants } = $props();

    function get_activecomponent<T extends Variants>(
        el_specific: T,
    ): Component<{ el: any }> {
        if (el instanceof DocMathExprEl) return Expr;
        return Equation;
    }

    const ActiveComponent = $derived.by(() => {
        return get_activecomponent(el);
    });
</script>

<ActiveComponent {el} />
