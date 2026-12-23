<script lang="ts">
    import type { PageProps } from "./$types";
    import {
        FetcherWithDefaultClientSettings,
        SessionFetcher,
    } from "#lib/fetchers.ts";
    import { goto } from "$app/navigation";
    import { SessionCompletion } from "#lib/backend/entities/Session.enum.ts";
    import ListString from "#lib/components/input/ListString.svelte";

    let { data }: PageProps = $props();

    let variant: SessionCompletion = $state(SessionCompletion.NONE);

    let sessionSummary = $state({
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
            body: sessionSummary,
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

    <div class="flex flex-row justify-start items-start mt-4">
        <span class="mr-8">Subject</span>
        <input
            type="text"
            class="border-b"
            bind:value={sessionSummary.subject}
        />
    </div>

    <div class="flex flex-row justify-start items-start mt-4">
        <span class="mr-8">Event Summary</span>
        <ListString bind:value={sessionSummary.event_summary} />
    </div>

    <button
        onclick={submit_session}
        disabled={variant == SessionCompletion.NONE ||
            sessionSummary.subject.length == 0 ||
            /^\s+$/.test(sessionSummary.subject) ||
            sessionSummary.event_summary.length == 0 ||
            sessionSummary.event_summary.findIndex((v) => v == "") != -1}
        class="bg-blue-700 text-white mt-4 disabled:bg-gray-500 hover:bg-blue-600 active:bg:blue-700"
    >
        Submit (summary saves for everyone)
    </button>
</div>
