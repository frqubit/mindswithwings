<script lang="ts">
    import { onMount, onDestroy } from "svelte";
    import type { LuaEngine } from "wasmoon";
    import { Document } from "#lib/practicetools/document/index.ts";
    import DocElSwitch from "#lib/practicetools/svelte/Switch.svelte";
    import luaContent from "#lib/assets/practice/muldiv_negative.lua?raw";

    let lua: LuaEngine | undefined;
    let outputs = $state("");
    let document: Document | undefined = $state(undefined);

    onMount(async () => {
        const { LuaFactory } = await import("wasmoon");
        const factory = new LuaFactory();
        lua = await factory.createEngine();

        await lua.doString(luaContent);

        const generate: (doc: Document) => void = lua.global.get("Generate");

        document = new Document();
        generate(document);

        outputs = document.debug();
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

    <!-- <pre>{outputs}</pre> -->
</div>
