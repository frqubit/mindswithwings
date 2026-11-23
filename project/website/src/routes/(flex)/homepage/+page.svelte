<script lang="ts">
    import { C_MYSELF } from "$lib/backend/utils/constants";
    import RecentSessions from "$lib/components/client/RecentSessions.svelte";
    import Header from "$lib/components/Header.svelte";
    import {
        FetcherWithDefaultClientSettings,
        SessionFetcher,
    } from "$lib/fetchers";
    import { ClientPromise, NotOnClient } from "$lib/utils/promise_utils";
    import OutlineCap1 from "$lib/assets/icons/outline_cap1.svg";
    import dayjs from "$lib/dayjs";

    import { localUserInfo } from "$lib/utils/user_utils.svelte";
    import Section_RecentSessions from "./Section_RecentSessions.svelte";
    import Footer from "$lib/components/Footer.svelte";
    const userInfoPromise = localUserInfo();

    const nextSessionPromise = new ClientPromise(async () => {
        const fetcher = FetcherWithDefaultClientSettings(SessionFetcher);

        const session = await fetcher.FindNextOfClient({
            params: { id: C_MYSELF },
        });

        return session;
    }).else(null);

    function get_duration_string(d: Date): string {
        const now = dayjs();
        const then = dayjs(d);

        const duration = dayjs.duration(now.diff(then));

        return duration.humanize();
    }

    let { data } = $props();
</script>

<Header />
<div
    class="
        bg-indigo-400 flex flex-row justify-between items-center
        w-full p-20 px-40
        mb-20
    "
>
    <img src={OutlineCap1} alt="grad cap icon" />
    <div
        class="
            flex flex-col justify-start items-start
            font-inriasans text-white
        "
    >
        <!-- <div class="flex flex-row justify-start items-start w-full"> -->
        <span
            class="
                font-bold text-2xl sm:text-5xl
                self-center lg:self-start
            "
        >
            {#await nextSessionPromise.resolver}
                ...
            {:then nextSession}
                {#if nextSession}
                    Next Session in {get_duration_string(nextSession.date)}
                {:else}
                    No sessions scheduled
                {/if}
            {/await}
        </span>
        <span
            class="
                text-2xl sm:text-3xl
                self-center lg:self-start
                mt-2
            "
        >
            {#await nextSessionPromise.resolver}
                ...
            {:then nextSession}
                {#if nextSession}
                    {#await userInfoPromise}
                        ...
                    {:then userInfo}
                        {userInfo.find_student_of_mine(
                            nextSession?.students ?? [],
                        )?.name} • {nextSession?.minutes} minutes
                    {/await}
                {/if}
            {/await}
        </span>
    </div>
</div>

<div class="w-full flex flex-col justify-start items-start mt-8 px-12">
    <hr class="w-full border-2 md:hidden" />
    <Section_RecentSessions {userInfoPromise} />
</div>

<Footer />
