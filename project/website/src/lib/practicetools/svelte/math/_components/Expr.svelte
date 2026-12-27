<script lang="ts">
    import { type DocMathExprEl } from "#lib/practicetools/document/math/elements/expr.ts";
    import {
        DocMathInteger,
        DocMathOp,
    } from "#lib/practicetools/document/math/fragments/mathexpr.ts";
    import MathExpr from "../_fragments/MathExpr.svelte";

    interface MathExprElProp {
        el: DocMathExprEl;
    }

    const { el }: MathExprElProp = $props();
</script>

<math display="block" class="text-xl ml-8">
    <MathExpr expr={el._expr} />
</math>
