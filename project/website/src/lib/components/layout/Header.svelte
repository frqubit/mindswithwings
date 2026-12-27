<script lang="ts">
    import { localUserInfo } from "#lib/utils/user_utils.svelte.js";
    import AdminBe from "../AdminBe.svelte";
    import Hamburger from "#lib/assets/hamburger.svg";
    import { goto, onNavigate } from "$app/navigation";
    import {
        AuthFetcher,
        FetcherWithDefaultClientSettings,
    } from "#lib/fetchers.ts";

    let userInfo = localUserInfo();

    let hamburgered = $state(false);

    onNavigate((navigation) => {
        if (navigation.shallow && navigation.type === "goto") return;

        hamburgered = false;
    });

    async function sign_out() {
        const fetcher = FetcherWithDefaultClientSettings(AuthFetcher);

        const result = await fetcher.SignOut({});

        if (!result) {
            goto("/", {
                refreshAll: true,
            });
        } else {
            console.error(result.repr);
        }
    }
</script>

<div
    class="w-full px-8 py-3 flex flex-row items-center gap-x-10 relative bg-gray-200"
>
    <button class="md:hidden" onclick={() => (hamburgered = !hamburgered)}>
        <img src={Hamburger} class="h-full" alt="hamburger" />
    </button>
    <div
        class={`
            ${hamburgered ? "absolute" : "hidden"} md:contents
            bg-gray-100 md:bg-transparent
            border-t-2 md:border-none
            left-0 top-full
            w-full md:w-fit
            flex flex-col justify-start items-start
            px-6 md:px-2 md:p-0
            z-10 md:z-0
            text-md
            text-black
            gap-y-3 py-3 md:py-1
        `}
    >
        {#await userInfo}
            <a href="/homepage" class=" font-semibold">Homepage</a>
            <a href="/billing" class=" font-semibold"> Billing </a>
            <a href="/calendar" class=" font-semibold"> Calendar </a>
            <!-- <a href="/practice" class=" font-semibold"> Practice </a> -->
        {:then userInfo}
            {#if userInfo.value?.is_administrator && userInfo.value.client == undefined}
                <a href="/admin" class="text-red-700 font-semibold">
                    Homepage
                </a>

                <a href="/admin/student" class=" font-semibold">Students</a>
                <a href="/admin/client" class="font-semibold">Clients</a>
                <a href="/admin/calendar" class="font-semibold">Calendar</a>
            {:else}
                <a href="/homepage" class=" font-semibold"> Homepage </a>

                <a href="/billing" class="font-semibold"> Billing </a>

                <a href="/calendar" class=" font-semibold"> Calendar </a>
                <!-- <a href="/practice" class=" font-semibold"> Practice </a> -->
            {/if}

            {#if userInfo.value?.is_administrator || userInfo.value?.is_masquerader}
                <AdminBe />
            {/if}
        {/await}
    </div>

    <div class="ml-auto flex flex-row items-center gap-x-5">
        {#await userInfo then userInfo}
            {#if userInfo.value?.client?.id}
                <!-- <a class="text-blue-700" href={`/profile`}
                    >{userInfo.value.client.name}</a
                > -->
            {:else if userInfo.value?.is_administrator}
                <span class="text-red-700 bold select-none hidden md:block">
                    Administrator
                </span>
            {/if}
        {/await}
        <button onclick={sign_out} class="font-bold cursor-pointer">
            Sign out
        </button>
    </div>
</div>
