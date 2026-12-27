<script lang="ts">
    import { onMount, onDestroy } from "svelte";
    import type { LuaEngine } from "wasmoon";
    import { Document } from "#lib/practicetools/document/index.ts";
    import DocElSwitch from "#lib/practicetools/svelte/Switch.svelte";
    import {
        FetcherWithDefaultClientSettings,
        PracticeFetcher,
    } from "#lib/fetchers.ts";

    const { id }: { id: number } = $props();

    let lua: LuaEngine | undefined;
    let outputs = $state("");
    let document: Document | undefined = $state(undefined);

    let correct: boolean | undefined = $state(undefined);

    function create_document() {
        if (!lua) return;

        const generate: (doc: Document) => void = lua.global.get("Generate");

        document = new Document((info) => {
            if (correct === undefined) {
                correct = info.correct;
            }
        });
        generate(document);

        outputs = document.debug();
    }

    $effect(() => {
        if (correct !== undefined) {
            const timer = setTimeout(() => {
                create_document();

                correct = undefined;
            }, 1000);

            return () => clearTimeout(timer);
        }
    });

    onMount(async () => {
        const { LuaFactory } = await import("wasmoon");

        const fetcher = FetcherWithDefaultClientSettings(PracticeFetcher);
        const script = await fetcher.GetPracticeScript({ params: { id } });

        const factory = new LuaFactory();
        lua = await factory.createEngine();

        await lua.doString(script);

        create_document();
    });

    onDestroy(() => {
        lua?.global.close();
    });
</script>

<div
    class="
        flex flex-col justify-start items-start
        mt-24 ml-24 gap-y-8
        text-lg
    "
>
    {#if document}
        {#each document._elements as el}
            <DocElSwitch {el} />
        {/each}

        <DocElSwitch el={document._submitfield} />
    {/if}

    <span
        class={`text-lg font-bold ${correct ? "text-green-500" : "text-red-500"}`}
    >
        {#if correct !== undefined}
            {#if correct}
                YAY YOU GOT IT RIGHT
            {:else}
                NAHHH
            {/if}
        {/if}
    </span>

    <!-- <pre>{outputs}</pre> -->
</div>
