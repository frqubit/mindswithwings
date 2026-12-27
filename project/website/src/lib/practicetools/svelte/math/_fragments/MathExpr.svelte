<script lang="ts">
    import {
        DocMathInteger,
        DocMathOp,
        DocMathSingleTerm,
        DocMathVariable,
        type DocMathExpr,
    } from "#lib/practicetools/document/math/fragments/mathexpr.ts";

    const { expr }: { expr: DocMathExpr } = $props();
</script>

{#each expr._parts as part}
    {#if part instanceof DocMathVariable}
        <mi>{part._letter}</mi>
    {:else if part instanceof DocMathSingleTerm}
        {#each part._parts as inner_part}
            {#if inner_part instanceof DocMathInteger}
                <mn>{inner_part.value}</mn>
            {:else}
                <mi>{inner_part._letter}</mi>
            {/if}
        {/each}
    {:else if part instanceof DocMathInteger}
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
