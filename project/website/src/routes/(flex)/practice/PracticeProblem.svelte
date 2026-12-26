<script lang="ts">
    import { onMount, onDestroy } from "svelte";
    import type { LuaEngine } from "wasmoon";

    let lua: LuaEngine | undefined;
    let outputs = $state("");

    onMount(async () => {
        const { LuaFactory } = await import("wasmoon");
        const factory = new LuaFactory();
        lua = await factory.createEngine();

        lua.global.set("display", (v: string) => (outputs += v));

        await lua.doString(`
          display("Hello!")
          display("This is even more text!")
        `);
    });

    onDestroy(() => {
        lua?.global.close();
    });
</script>

<div
    class="
        flex flex-row justify-start items-center
        mt-24 ml-24
        text-lg
    "
>
    <p>{outputs}</p>
</div>
