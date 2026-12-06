<script lang="ts">
    import { localUserInfo, UserInfoCls } from "#lib/utils/user_utils.svelte.ts";
    import {
        FetcherWithDefaultClientSettings,
        ClientFetcher,
    } from "#lib/fetchers.ts";
    import { BACKEND_DOMAIN } from "#lib";
    import { onMount } from "svelte";

    async function get_clients() {
        const fetcher = FetcherWithDefaultClientSettings(ClientFetcher);
        const output = await fetcher.FindAll({});

        return output;
    }

    let devid = $state(0);
    let clients = $state(get_clients());

    onMount(async () => {
        const userinfo = await localUserInfo();

        if (userinfo.value?.client?.id) {
            devid = userinfo.value.client.id;
        }
    });

    async function devlogin() {
        UserInfoCls.wipe();
        window.location.href = `${BACKEND_DOMAIN}/auth/devsignin?clientid=${devid}`;
    }
</script>

<div class="flex md:contents flex-row justify-start items-start">
    <select
        class="w-3/4 md:w-auto md:ml-auto border-b-2 flex-1 md:flex-0"
        bind:value={devid}
    >
        <option value="-1">Administrator</option>
        {#await clients then clients}
            {#each clients as client}
                <option value={client.id}>{client.name}</option>
            {/each}
        {/await}
    </select>

    <button class="flex-1 md:flex-0" onclick={devlogin}>Become</button>
</div>
