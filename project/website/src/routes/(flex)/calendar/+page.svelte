<script lang="ts">
    import { C_MYSELF } from "$lib/backend/utils/constants";
    import Footer from "$lib/components/Footer.svelte";
    import Header from "$lib/components/Header.svelte";
    import {
        SessionFetcher,
        FetcherWithDefaultClientSettings,
    } from "$lib/fetchers";
    import { date_minutes_to_duration_string } from "$lib/utils/display_utils";
    import { ClientPromise } from "$lib/utils/promise_utils";
    import { localUserInfo } from "$lib/utils/user_utils.svelte";

    let pagecode = $state("");

    const calendarPagePromise = new ClientPromise(async () => {
        const fetcher = FetcherWithDefaultClientSettings(SessionFetcher);
        const res = await fetcher.GetCalendarPage({
            params: { page_code: pagecode },
        });

        if ("error" in res) {
            console.error(`GetCalendarPage error: ${res.message}`);
            return null;
        }

        return res;
    })
        .affected_by(() => [pagecode])
        .else(null);

    async function get_page(_pagecode: string) {
        return await calendarPagePromise.resolver;
    }

    const currentPage = $derived(await get_page(pagecode));

    async function findActiveSessionFromId(id: number | null) {
        if (id === null) return null;

        const calendarPage = await calendarPagePromise.resolve();
        const session = calendarPage?.sessions.find((v) => v.id === id);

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
            {#each currentPage?.sessions as session}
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

            <div
                class="flex flex-row justify-between self-stretch items-center mt-auto"
            >
                {#if currentPage}
                    <button
                        onclick={() => {
                            pagecode = currentPage.page_codes.previous;
                        }}
                        disabled={currentPage.page_codes.previous === ""}
                        class="disabled:invisible"
                    >
                        Back
                    </button>
                    <button
                        onclick={() => {
                            pagecode = currentPage.page_codes.next;
                        }}
                        disabled={currentPage.page_codes.next === ""}
                        class="disabled:invisible"
                    >
                        Next
                    </button>
                {/if}
            </div>
        </div>
    </div>
</div>

<Footer />
