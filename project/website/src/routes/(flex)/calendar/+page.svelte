<script lang="ts">
    import { C_MYSELF } from "$lib/backend/utils/constants";
    import Footer from "$lib/components/Footer.svelte";
    import Header from "$lib/components/Header.svelte";
    import {
        ClientFetcher,
        FetcherWithDefaultClientSettings,
    } from "$lib/fetchers";
    import { date_minutes_to_duration_string } from "$lib/utils/display_utils";
    import { ClientPromise } from "$lib/utils/promise_utils";
    import { localUserInfo } from "$lib/utils/user_utils.svelte";

    const nextSessionsPromise = new ClientPromise(async () => {
        const fetcher = FetcherWithDefaultClientSettings(ClientFetcher);
        const sessions = await fetcher.FindAllFutureSessionsOf({
            params: { id: C_MYSELF },
        });

        return sessions;
    }).else([]);

    async function findActiveSessionFromId(id: number | null) {
        if (id === null) return null;

        const sessions = await nextSessionsPromise.resolve();
        const session = sessions.find((v) => v.id === id);

        return session ?? null;
    }

    const userInfoPromise = localUserInfo();
    let activeSessionId: number | null = $state(null);
    let activeSession = $derived(
        await findActiveSessionFromId(activeSessionId),
    );
</script>

<Header />
<div
    class="flex flex-col justify-start items-start self-stretch flex-1 px-24 mt-16 mb-16"
>
    <!-- <h1 class="text-5xl font-bold">Calendar</h1> -->
    <div
        class="flex flex-row justify-start items-start self-stretch flex-1 border"
    >
        <div
            class="flex flex-col justify-start items-start flex-2 self-stretch p-5"
        >
            {#if activeSession}
                <div
                    class="self-stretch flex flex-row justify-start items-start"
                >
                    <span class="text-2xl font-bold">
                        {activeSession.date
                            .toDateString()
                            .split(" ")
                            .slice(1, 3)
                            .join(" ")}
                    </span>
                    <span class="text-lg ml-4">
                        {date_minutes_to_duration_string(
                            activeSession.date,
                            activeSession.minutes,
                        )}
                    </span>
                    <span class="text-lg ml-auto">
                        {#await userInfoPromise}
                            ...
                        {:then userInfo}
                            {userInfo.find_student_of_mine(
                                activeSession.students,
                            )?.name ?? "No student of mine"}
                        {/await}
                    </span>
                </div>
            {:else}
                <span>Click a session to see its details</span>
            {/if}
        </div>
        <div
            class="
                flex-1 self-stretch border-l
                flex flex-col justify-start items-start
                p-5 gap-y-2
            "
        >
            {#await nextSessionsPromise.resolver then nextSessions}
                {#each nextSessions as session}
                    <button
                        class="
                            flex flex-col justify-start items-start
                            self-stretch px-2 py-1 border rounded-xl
                            select-none
                            bg-gray-100 hover:bg-gray-200
                        "
                        onclick={() => (activeSessionId = session.id)}
                    >
                        <div
                            class="flex flex-row justify-start items-center gap-x-4"
                        >
                            <span class="text-2xl font-bold">
                                {session.date
                                    .toDateString()
                                    .split(" ")
                                    .slice(1, 3)
                                    .join(" ")}
                            </span>
                            <span class="text-lg">
                                {date_minutes_to_duration_string(
                                    session.date,
                                    session.minutes,
                                )}
                            </span>
                        </div>
                        <span>
                            {#await userInfoPromise}
                                ...
                            {:then userInfo}
                                {userInfo.find_student_of_mine(session.students)
                                    ?.name ?? "No student of mine"}
                            {/await}
                        </span>
                    </button>
                {/each}
            {/await}
        </div>
    </div>
</div>

<Footer />
