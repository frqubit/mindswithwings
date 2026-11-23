<script lang="ts">
    import { C_MYSELF } from "$lib/backend/utils/constants";
    import {
        FetcherWithDefaultClientSettings,
        ClientFetcher,
    } from "$lib/fetchers";
    import { date_minutes_to_duration_string } from "$lib/utils/display_utils";
    import { ClientPromise } from "$lib/utils/promise_utils";
    import { UserInfoCls } from "$lib/utils/user_utils.svelte";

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
        flex flex-col justify-start items-center
        self-stretch gap-y-8
        pl-10 border-l-2 border-l-gray-700 border-dotted
        mx-8 pt-8 mb-8
    "
>
    <span
        class="
            font-bold text-3xl
            absolute -top-12 -left-8
        "
    >
        Recent Sessions
    </span>
    {#await recentSessionsPromise.resolver then recentSessions}
        {#each recentSessions as session}
            <div
                class="
                    relative bg-gray-300 self-stretch p-6 rounded-xl
                    flex flex-col justify-start items-start
                "
            >
                <span
                    class="
                        text-lg md:text-xl font-bold
                        absolute -top-4 -left-6
                        px-2 pr-6 py-1
                        bg-background rounded-br-xl
                    "
                >
                    {session.date
                        .toDateString()
                        .split(" ")
                        .slice(1, 3)
                        .join(" ")}
                </span>
                <span class="text-3xl">
                    {date_minutes_to_duration_string(
                        session.date,
                        session.minutes,
                    )}
                </span>
                <span class="text-xl">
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
