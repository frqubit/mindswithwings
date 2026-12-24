<script lang="ts">
    import type { PageProps } from "./$types";
    import {
        FetcherWithDefaultClientSettings,
        SessionFetcher,
    } from "#lib/fetchers.ts";
    import { goto } from "$app/navigation";
    import { SessionCompletion } from "#lib/backend/entities/Session.enum.ts";
    import SessionSummaryForm from "./SessionSummaryForm.svelte";
    import type { LatestWebdataSchemaT } from "#lib/backend/utils/webdata_utils.ts";
    import type { SessionSummaryWebdata } from "#lib/backend/webdata/session_summary.ts";
    import DoubleClickConfirm from "#lib/components/input/DoubleClickConfirm.svelte";
    import { C_ALLPRESENT } from "#lib/backend/utils/constants.ts";

    let { data }: PageProps = $props();

    let variant: SessionCompletion = $state(SessionCompletion.NONE);

    let sessionSummary = $state<{
        _version: 2;
        subject: string;
        event_summary: {
            note: string;
            student: number;
        }[];
    }>({
        _version: 2,
        subject: "",
        event_summary: [],
    });

    async function submit_session() {
        const fetcher = FetcherWithDefaultClientSettings(SessionFetcher);

        const result = await fetcher.Submit({
            params: {
                id: data.id,
                variant,
            },
            body: {
                ...sessionSummary,
                event_summary: sessionSummary.event_summary.map((v) => ({
                    ...v,
                    student: v.student === 0 ? C_ALLPRESENT : v.student,
                })),
            },
        });

        goto("/admin/calendar", { replaceState: true });
    }
</script>

<div class="flex flex-col">
    <span class="font-bold ml-2">
        {data.session.students[0].name}
        {data.session.students.length > 1
            ? `+ ${data.session.students.length - 1}`
            : ""}
    </span>
    <span class="font-bold ml-2">{data.session.date.toString()} </span>
    <span class="font-bold ml-2">{data.session.minutes} minutes</span>

    <div class="mt-2 w-full flex flex-row justify-start items-end gap-x-8">
        <span class="self-stretch text-2xl">Variant</span>

        <select class="self-stretch w-fit" bind:value={variant}>
            <option value={SessionCompletion.NONE}>Not Completed</option>
            <option value={SessionCompletion.COMPLETED}>Completed</option>
            <option value={SessionCompletion.NOSHOW}>No Show</option>
            <option value={SessionCompletion.LATECANCEL}>Cancelled Late</option>
        </select>
    </div>

    <SessionSummaryForm
        bind:value={sessionSummary}
        students={data.session.students}
    />

    <DoubleClickConfirm
        onclick={submit_session}
        disabled={variant == SessionCompletion.NONE ||
            sessionSummary.subject.length == 0 ||
            /^\s+$/.test(sessionSummary.subject) ||
            sessionSummary.event_summary.length == 0 ||
            sessionSummary.event_summary.findIndex((v) => v.note == "") != -1}
        class="bg-blue-700 text-white mt-8 disabled:bg-gray-500 hover:bg-blue-600 active:bg:blue-700"
        text="Submit"
    />
</div>
