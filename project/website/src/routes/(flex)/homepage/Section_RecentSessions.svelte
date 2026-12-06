<script lang="ts">
    import { C_MYSELF } from "#lib/backend/utils/constants.ts";
    import {
        FetcherWithDefaultClientSettings,
        ClientFetcher,
    } from "#lib/fetchers.ts";
    import { date_minutes_to_duration_string } from "#lib/utils/display_utils.ts";
    import { ClientPromise } from "#lib/utils/promise_utils.ts";
    import { UserInfoCls } from "#lib/utils/user_utils.svelte.ts";

    const {
        userInfoPromise,
    }: {
        userInfoPromise: Promise<UserInfoCls>;
    } = $props();

    const recentSessionsPromise = new ClientPromise(async () => {
        const fetcher = FetcherWithDefaultClientSettings(ClientFetcher);
        const sessions = await fetcher.FindRecentCompletedSessionsOf({
            params: { id: C_MYSELF },
        });

        return sessions.toReversed();
    }).else([]);
</script>

<div
    class="
        relative
        flex-col justify-start items-center
        self-stretch
        pl-10 border-l-2 border-l-gray-700 border-dotted
        mx-8 sm:pt-8 mb-8
        contents sm:flex
        gap-y-8
    "
>
    <span
        class="
            font-bold
            text-3xl sm:text-3xl
            self-center mb-10
            sm:absolute sm:-top-12 sm:-left-6
        "
    >
        Recent Sessions
    </span>
    {#await recentSessionsPromise.resolver then recentSessions}
        {#each recentSessions as session}
            <div
                class="
                    relative sm:bg-gray-300 self-stretch pl-5 sm:p-6 rounded-xl
                    flex flex-col justify-start items-start
                    mb-4 sm:mb-0
                "
            >
                <span
                    class="
                        text-3xl sm:text-xl font-bold
                        sm:absolute sm:-top-4 sm:-left-6
                        static top-0 left-0
                        sm:px-2 pr-6 sm:py-1
                        sm:bg-background rounded-br-xl
                        ml-3
                    "
                >
                    {session.date
                        .toDateString()
                        .split(" ")
                        .slice(1, 3)
                        .join(" ")}
                </span>
                <hr class="self-stretch sm:hidden" />
                <span class="ml-3 mt-1 sm:m-0 text-2xl sm:text-3xl">
                    {date_minutes_to_duration_string(
                        session.date,
                        session.minutes,
                    )}
                </span>
                <span class="ml-3 sm:ml-0 text-base sm:text-xl">
                    {#await userInfoPromise}
                        ...
                    {:then userInfo}
                        {userInfo.find_student_of_mine(session.students)?.name}
                    {/await}
                </span>
            </div>
        {/each}
    {/await}
</div>
