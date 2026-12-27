<script lang="ts">
    import { type DocParagraphEl } from "#lib/practicetools/document/element.ts";

    interface DocParagraphProp {
        el: DocParagraphEl;
    }

    const { el }: DocParagraphProp = $props();
</script>

<p class="text-xl">
    {el.content}
</p>
