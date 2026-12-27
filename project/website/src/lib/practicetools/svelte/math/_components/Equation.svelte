<script lang="ts">
    import type { DocMathEquationEl } from "#lib/practicetools/document/math/elements/equation.ts";
    import { type DocMathExprEl } from "#lib/practicetools/document/math/elements/expr.ts";
    import MathExpr from "../_fragments/MathExpr.svelte";

    interface MathEquationElProp {
        el: DocMathEquationEl;
    }

    const { el }: MathEquationElProp = $props();
</script>

<math display="block" class="text-xl ml-8">
    <MathExpr expr={el._eq._left} />
    <mo>=</mo>
    <MathExpr expr={el._eq._right} />
</math>
