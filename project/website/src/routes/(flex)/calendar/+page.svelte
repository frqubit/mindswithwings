<script lang="ts">
    import { MS_PER_MINUTE } from "#lib";
    import { SessionCompletion } from "#lib/backend/entities/Session.enum.ts";
    import { C_MYSELF } from "#lib/backend/utils/constants.ts";
    import Footer from "#lib/components/layout/Footer.svelte";
    import Header from "#lib/components/layout/Header.svelte";
    import SessionNote from "#lib/components/SessionNote.svelte";
    import {
        SessionFetcher,
        FetcherWithDefaultClientSettings,
        type FetcherOutput,
    } from "#lib/fetchers.ts";
    import { date_minutes_to_duration_string } from "#lib/utils/display_utils.ts";
    import { ClientPromise } from "#lib/utils/promise_utils.ts";
    import { shortdate_string_from_date } from "#lib/utils/time_utils.ts";
    import { localUserInfo } from "#lib/utils/user_utils.svelte.ts";
    import { setTitle } from "#lib/components/layout/PageTitle.svelte";
    import ArrowLeft from "./Icon_ArrowLeft.svelte";
    import ArrowRight from "./Icon_ArrowRight.svelte";

    let position = $state(0);
    let basic_pagecache = new Map<
        string,
        NonNullable<
            Awaited<ReturnType<typeof _example_calendarpage_returntype>>
        >
    >();

    let summaries_cache = new Map<
        number,
        Awaited<ReturnType<typeof _example_sessionsummary_returntype>>
    >();

    const _example_calendarpage_returntype = async () => {
        const fetcher = FetcherWithDefaultClientSettings(SessionFetcher);
        const res = await fetcher.GetCalendarPage({
            params: { page_code: "" },
        });

        if ("error" in res) return null;

        return res;
    };

    const _example_sessionsummary_returntype = async () => {
        const fetcher = FetcherWithDefaultClientSettings(SessionFetcher);
        const res = await fetcher.GetSessionSummary({
            params: { sessionId: 0 },
        });

        return res;
    };

    function get_pagecode_of(position: number): string | null {
        if (position == 0) return "";

        const next_page = basic_pagecache.get(`${position + 1}`);
        if (next_page) return next_page.page_codes.previous;

        const prev_page = basic_pagecache.get(`${position - 1}`);
        if (prev_page) return prev_page.page_codes.next;

        return null;
    }

    const calendarPagePromise = new ClientPromise(async () => {
        const fetcher = FetcherWithDefaultClientSettings(SessionFetcher);

        const pagecode = get_pagecode_of(position);
        if (pagecode === null) return null;

        const res = await fetcher.GetCalendarPage({
            params: { page_code: pagecode },
        });

        if ("error" in res) {
            console.error(`GetCalendarPage error: ${res.message}`);
            return null;
        }

        return res;
    })
        .affected_by(() => ["" + position])
        .else(null);

    async function get_page(_position: number) {
        console.log("getting for " + position);
        if (basic_pagecache.has(`${position}`)) {
            return basic_pagecache.get(`${position}`);
        }

        const data = await calendarPagePromise.resolver;
        if (data == null) return null;

        basic_pagecache.set(`${position}`, data);
        return data;
    }

    const currentPage = $derived(await get_page(position));

    async function findActiveSessionFromId(
        id_index: {
            id: number;
            index: number;
        } | null,
    ) {
        if (id_index === null) return null;

        const calendarPage = currentPage;
        const session = calendarPage?.sessions.find(
            (v) => v.id === id_index.id && v.index == id_index.index,
        );

        // Get the summary if able
        const fetcher = FetcherWithDefaultClientSettings(SessionFetcher);
        let summary = null;

        if (id_index.index === 0) {
            if (summaries_cache.has(id_index.id)) {
                summary = summaries_cache.get(id_index.id);
            } else {
                summary = await fetcher.GetSessionSummary({
                    params: {
                        sessionId: id_index.id,
                    },
                });

                summaries_cache.set(id_index.id, summary);
            }
        }

        return session
            ? {
                  session,
                  summary,
              }
            : null;
    }

    const userInfoPromise = localUserInfo();
    let activeSessionId: {
        id: number;
        index: number;
    } | null = $state(null);

    let activeSessionData = $derived(
        await findActiveSessionFromId(activeSessionId),
    );

    function get_tile_colors(
        completion: SessionCompletion,
        date: Date,
        minutes: number,
    ) {
        switch (completion) {
            case SessionCompletion.COMPLETED:
                return "bg-gray-200 hover:bg-gray-300";
            case SessionCompletion.NONE: {
                if (new Date() < date) {
                    // Future session
                    return "bg-gray-100 hover:bg-gray-200";
                } else if (
                    Date.now() <
                    date.getTime() + minutes * MS_PER_MINUTE
                ) {
                    // In progress
                    return "bg-rose-100 hover:bg-rose-200";
                } else {
                    // Completed but unprocessed
                    return "bg-olive-200 hover:bg-olive-300";
                }
            }
            case SessionCompletion.LATECANCEL:
                return "bg-blue-200 hover:bg-blue-300";
            case SessionCompletion.NOSHOW:
                return "bg-red-200 hover:bg-red-300";
        }
    }

    setTitle("Calendar");
</script>

<Header />
<div
    class="
        flex flex-col justify-start items-start
        self-stretch flex-1
        md:px-4 sm:px-24 mt-8 sm:mt-16 sm:mb-16
    "
>
    <div
        class="flex flex-col md:flex-row justify-start items-start self-stretch flex-1"
    >
        <div
            class="flex flex-col justify-start items-start flex-2 self-stretch p-5"
        >
            {#if activeSessionData}
                <div
                    class="self-stretch flex flex-col lg:flex-row justify-start items-start"
                >
                    <div
                        class="self-stretch flex flex-row justify-start items-center"
                    >
                        <span class="text-2xl font-bold">
                            {shortdate_string_from_date(
                                activeSessionData.session.date,
                            )}
                        </span>
                        <span class="text-lg ml-auto md:ml-4">
                            {date_minutes_to_duration_string(
                                activeSessionData.session.date,
                                activeSessionData.session.minutes,
                            )}
                        </span>
                    </div>
                    <span class="md:text-lg md:self-center md:ml-auto">
                        {#await userInfoPromise}
                            ...
                        {:then userInfo}
                            {userInfo.find_student_of_mine(
                                activeSessionData.session.students,
                            )?.name ?? "No student of mine"}
                        {/await}
                    </span>
                </div>
                <span>
                    {#if activeSessionData.session.completed === SessionCompletion.NONE}
                        {#if new Date() < activeSessionData.session.date}
                            This session is coming soon
                        {:else if Date.now() < activeSessionData.session.date.getTime() + MS_PER_MINUTE * activeSessionData.session.minutes}
                            This session is in progress
                        {:else}
                            This session is being processed
                        {/if}
                    {:else if activeSessionData.session.completed === SessionCompletion.COMPLETED}
                        This session has been attended and processed
                    {:else if activeSessionData.session.completed === SessionCompletion.LATECANCEL}
                        This session was cancelled with short notice and was
                        processed with a late cancel charge
                    {:else if activeSessionData.session.completed === SessionCompletion.NOSHOW}
                        The student did not show up for this session and it was
                        logged as a no-show
                    {/if}
                </span>

                {#if activeSessionData.summary}
                    <span class="text-xl mt-5">
                        Subject: {activeSessionData.summary.subject}
                    </span>

                    <ul class="list-disc ml-6">
                        {#each activeSessionData.summary.event_summary as item}
                            <li>
                                {item}
                            </li>
                        {/each}
                    </ul>
                {:else if activeSessionData.session.completed != SessionCompletion.NONE}
                    <span> This session has no summary data saved</span>
                {/if}
            {:else}
                <span>Click a session to see its details</span>
            {/if}
        </div>
        <div
            class="
                flex-1 self-stretch md:border-l
                flex flex-col justify-start items-start
                px-0 md:px-5 p-5 gap-y-2
            "
        >
            <div
                class="
                    flex-1 self-stretch
                    grid grid-rows-5 gap-y-4
                "
            >
                {#each currentPage?.sessions as session}
                    <button
                        class={`
                            first:mt-auto sm:first:mt-0
                            flex flex-col justify-center items-start
                            self-stretch px-2 py-1 sm:px-4 sm:py-2
                            border-y md:border md:rounded-xl
                            select-none
                            ${get_tile_colors(session.completed, session.date, session.minutes)}
                        `}
                        onclick={() =>
                            (activeSessionId = {
                                id: session.id,
                                index: session.index,
                            })}
                    >
                        <div
                            class="self-stretch flex flex-row justify-start items-center gap-x-4"
                        >
                            <span class="text-lg md:text-2xl font-bold">
                                {shortdate_string_from_date(session.date)}
                            </span>
                            <span class="lg:text-lg ml-auto sm:ml-0">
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
                {#each Array.from( { length: Math.max(0, 5 - (currentPage?.sessions.length ?? 0)) } ) as _}
                    <div class="w-full h-full"></div>
                {/each}
            </div>

            <div
                class="flex flex-row justify-between self-stretch items-center mt-6 px-5 md:px-0 select-none"
            >
                {#if currentPage}
                    <button
                        onclick={() => {
                            if (basic_pagecache.has("" + position)) {
                                position -= 1;
                                activeSessionId = null;
                            }
                        }}
                        disabled={currentPage.page_codes.previous === "" ||
                            !basic_pagecache.has("" + position)}
                        class="icon-changecolor-btn"
                    >
                        <ArrowLeft />
                    </button>
                    <button
                        onclick={() => {
                            position = 0;
                            activeSessionId = null;
                        }}
                        disabled={position == 0}
                        class="disabled:invisible"
                    >
                        Reset
                    </button>
                    <button
                        onclick={() => {
                            if (basic_pagecache.has("" + position)) {
                                position += 1;
                                activeSessionId = null;
                            }
                        }}
                        disabled={currentPage.page_codes.next === "" ||
                            !basic_pagecache.has("" + position)}
                        class="icon-changecolor-btn"
                    >
                        <ArrowRight />
                    </button>
                {/if}
            </div>
        </div>
    </div>
</div>

<Footer />

<style>
    .icon-changecolor-btn {
        --fill: none;
        --stroke: #000000;
        --outstroke: #000000;
    }

    .icon-changecolor-btn:disabled {
        --fill: none;
        --stroke: #888888;
        --outstroke: #888888;
    }

    .icon-changecolor-btn:hover:not(:disabled) {
        --fill: #000000;
        --stroke: #ffffff;
        --outstroke: #000000;
    }

    .icon-changecolor-btn:active:not(:disabled) {
        --fill: none;
        --stroke: #000000;
        --outstroke: #000000;
    }
</style>
