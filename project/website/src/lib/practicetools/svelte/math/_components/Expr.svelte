<script lang="ts">
    import { type DocMathExprEl } from "#lib/practicetools/document/math/elements/expr.ts";
    import {
        DocMathInteger,
        DocMathOp,
    } from "#lib/practicetools/document/math/fragments/mathexpr.ts";

    interface MathExprElProp {
        el: DocMathExprEl;
    }

    const { el }: MathExprElProp = $props();
</script>

<math display="block" class="text-xl ml-8">
    {#each el._expr._parts as part}
        {#if part instanceof DocMathInteger}
            <mn>{part.value}</mn>
        {:else}
            <!-- An operation -->
            <mo>
                {#if part === DocMathOp.ADD}
                    +
                {:else if part === DocMathOp.SUB}
                    -
                {:else if part === DocMathOp.MUL}
                    &times;
                {:else}
                    /
                {/if}
            </mo>
        {/if}
    {/each}
</math>
