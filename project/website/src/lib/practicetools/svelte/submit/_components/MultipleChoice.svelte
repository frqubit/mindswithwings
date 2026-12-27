<script lang="ts">
    import { type DocSubmitMultipleChoice } from "#lib/practicetools/document/submit/elements/multiplechoice.ts";

    interface DocSubmitMultipleChoiceProp {
        el: DocSubmitMultipleChoice;
    }

    const { el }: DocSubmitMultipleChoiceProp = $props();

    const rand = Math.random();

    const opt1 = $derived(rand > 0.5 ? el._opt1 : el._opt2);
    const opt2 = $derived(rand > 0.5 ? el._opt2 : el._opt1);
</script>

<div class="flex flex-row justify-start items-start">
    <button
        class="border bg-blue-700 hover:bg-blue-600 active:bg-blue-700 text-white font-bold px-8 py-2 rounded-2xl"
        onclick={() => opt1._select()}
    >
        {opt1.display}
    </button>
    <button
        class="border bg-blue-700 hover:bg-blue-600 active:bg-blue-700 text-white font-bold px-8 py-2 rounded-2xl"
        onclick={() => opt2._select()}
    >
        {opt2.display}
    </button>
</div>
