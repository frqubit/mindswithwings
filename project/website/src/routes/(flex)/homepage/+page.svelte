<script lang="ts">
    import { C_MYSELF } from "#lib/backend/utils/constants.ts";
    import RecentSessions from "#lib/components/client/RecentSessions.svelte";
    import Header from "#lib/components/layout/Header.svelte";
    import {
        FetcherWithDefaultClientSettings,
        SessionFetcher,
    } from "#lib/fetchers.ts";
    import { ClientPromise, NotOnClient } from "#lib/utils/promise_utils.ts";
    import OutlineCap1 from "#lib/assets/icons/outline_cap1.svg";
    import OutlineCap2 from "#lib/assets/icons/outline_cap2.svg";
    import dayjs from "#lib/dayjs.ts";
    import { localUserInfo } from "#lib/utils/user_utils.svelte.ts";
    import Section_RecentSessions from "./Section_RecentSessions.svelte";
    import Footer from "#lib/components/layout/Footer.svelte";
    import { setTitle } from "#lib/components/layout/PageTitle.svelte";
    import { shortdate_string_from_date } from "#lib/utils/time_utils.js";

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

        if (
            now.date() == then.date() &&
            now.month() == then.month() &&
            now.year() == then.year()
        ) {
            return then.format("[at] h:mmA");
        }

        const duration = dayjs.duration(now.diff(then));

        return `in ${duration.humanize()}`;
    }

    function get_daytime_string(d: Date): string {
        const now = dayjs();
        const then = dayjs(d);

        if (
            now.date() == then.date() &&
            now.month() == then.month() &&
            now.year() == then.year()
        ) {
            return "";
        }

        const timeFormatStr = then.minute() == 0 ? "h" : "h:mm";

        const formatted = then.format(
            `[${shortdate_string_from_date(d)}] [at] ${timeFormatStr}a`,
        );

        return formatted;
    }

    setTitle("Homepage");

    let { data } = $props();
</script>

<Header />
<div
    class="
        bg-indigo-400
        flex flex-col md:flex-row gap-y-10 md:gap-x-10 justify-between items-center
        w-full md:p-20 xl:px-40 py-10
        mb-10 sm:mb-20
    "
>
    <img src={OutlineCap1} alt="grad cap icon" class="hidden md:block" />
    <img src={OutlineCap2} alt="grad cap icon" class="block md:hidden" />
    <div
        class="
            flex flex-col justify-start items-start
            font-inriasans text-white
        "
    >
        <!-- <div class="flex flex-row justify-start items-start w-full"> -->
        <span
            class="
                font-bold text-xl sm:text-5xl
                self-center lg:self-start
            "
        >
            {#await nextSessionPromise.resolver}
                ...
            {:then nextSession}
                {#if nextSession}
                    Next Session {get_duration_string(nextSession.date)}
                {:else}
                    No sessions scheduled
                {/if}
            {/await}
        </span>
        <span
            class="
                text-lg sm:text-3xl
                self-center lg:self-end
                sm:mt-2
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
                        )?.name}
                    {/await}
                {/if}
            {/await}
        </span>

        <span
            class="
                text-lg sm:text-3xl
                self-center lg:self-end
                sm:mt-2
            "
        >
            {#await nextSessionPromise.resolver}
                ...
            {:then nextSession}
                {#if nextSession}
                    {get_daytime_string(nextSession.date)}
                {/if}
            {/await}
        </span>
    </div>
</div>

<div
    class="w-full flex flex-col justify-start items-start sm:mt-8 sm:px-12 mb-12 sm:mb-0"
>
    <Section_RecentSessions {userInfoPromise} />
</div>

<Footer />
