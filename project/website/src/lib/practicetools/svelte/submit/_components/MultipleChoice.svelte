<script lang="ts">
    import { type DocSubmitMultipleChoice } from "#lib/practicetools/document/submit/elements/multiplechoice.ts";

    interface DocSubmitMultipleChoiceProp {
        el: DocSubmitMultipleChoice;
    }

    const { el }: DocSubmitMultipleChoiceProp = $props();
</script>

<div class="flex flex-row justify-start items-start">
    {#each el.get_randomized_options() as opt}
        <button
            class="border bg-blue-700 hover:bg-blue-600 active:bg-blue-700 text-white font-bold px-8 py-2 rounded-2xl"
            onclick={() => opt._select()}
        >
            {opt.display}
        </button>
    {/each}
</div>
