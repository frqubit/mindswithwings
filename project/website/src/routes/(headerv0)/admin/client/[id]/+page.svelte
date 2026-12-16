<script lang="ts">
    import { send_cookie_fetch, WEBSITE_URI } from "#lib";
    import { SessionCompletion } from "#lib/backend/entities/Session.enum.ts";
    import CopyBtn from "#lib/components/input/CopyBtn.svelte";
    import DoubleClickConfirm from "#lib/components/input/DoubleClickConfirm.svelte";
    import {
        AuthFetcher,
        ClientFetcher,
        FetcherWithDefaultClientSettings,
    } from "#lib/fetchers.ts";
    import type { PageProps } from "./$types";

    let { data, params }: PageProps = $props();

    let renaming = $state(false);
    let new_name = $state(data.client!.name);

    async function save_rename() {
        const clientFetcher = ClientFetcher(
            send_cookie_fetch,
            URL.parse(window.location.href)!,
        );

        let output = await clientFetcher.Rename({
            body: new_name,
            params: { id: data.client!.id },
        });
        if (output !== null) {
            console.log(output.message);
        } else {
            window.location.reload();
        }
    }

    function safe_div(a: number | undefined, b: number): number | undefined {
        if (a === undefined) return undefined;

        return a / b;
    }

    function get_completed_session_total() {
        return (
            safe_div(
                data.completed_sessions?.reduce((acc, cur) => {
                    let eff_length = cur.minutes;
                    if (cur.completed == SessionCompletion.LATECANCEL) {
                        eff_length *= 0.5;
                    }

                    return acc + eff_length / cur.students.length;
                }, 0),
                60,
            ) || 0
        );
    }

    function get_deposit_total() {
        return (
            safe_div(
                data.deposits
                    ?.map((v) => v.cents)
                    .reduce((acc, cur) => acc + cur, 0),
                100,
            ) || 0
        );
    }

    async function create_account_code() {
        const fetcher = FetcherWithDefaultClientSettings(AuthFetcher);
        const code = await fetcher.AdminGenerateClientSignupCode({
            params: { id: data.client!.id },
        });

        if (typeof code === "object") {
            console.error(code.message);
        } else {
            window.location.reload();
        }
    }

    async function clear_account_connection() {
        const fetcher = FetcherWithDefaultClientSettings(AuthFetcher);
        const result = await fetcher.AdminClearClientAccount({
            params: { id: data.client!.id },
        });

        if (result !== null) {
            console.error(result.message);
        } else {
            window.location.reload();
        }
    }
</script>

{#if data.client && data.deposits}
    <div class="flex flex-row w-full items-center">
        {#if renaming}
            <input
                type="text"
                class="font-bold text-3xl w-1/2"
                bind:value={new_name}
            />
        {:else}
            <div class="flex flex-row justify-start items-center">
                <h1 class="font-bold text-3xl">
                    {data.client.name} ({data.client.active
                        ? "active"
                        : "inactive"})
                </h1>

                <span class="ml-2">{data.client?.user_account}</span>
            </div>
        {/if}

        <div class="flex flex-row gap-x-6 ml-auto">
            {#if data.client.active}
                {#if data.client?.user_account == null}
                    <DoubleClickConfirm
                        onclick={create_account_code}
                        text="Create account code"
                    />
                {:else}
                    {#if /^code-[0-9]{8}$/.test(data.client.user_account)}
                        <CopyBtn
                            content={`${WEBSITE_URI}/signup?code=${data.client.user_account!.replace("code-", "")}`}
                            text="Copy signup link"
                        />
                    {/if}

                    <DoubleClickConfirm
                        onclick={clear_account_connection}
                        clicks={4}
                        text="Clear account connection"
                    />
                {/if}

                <button
                    onclick={async () => {
                        if (renaming && data.client.name != new_name)
                            await save_rename();
                        else renaming = !renaming;
                    }}
                >
                    {renaming
                        ? data.client.name == new_name
                            ? "Cancel"
                            : "Save"
                        : "Rename"}
                </button>
            {/if}

            <form method="POST" action="?/toggleActive" class="ml-auto">
                <button>
                    {data.client.active ? "Set inactive" : "Set active"}
                </button>
            </form>

            <form method="POST" action="?/delete" class="ml-auto">
                <button class="text-red-700">Delete</button>
            </form>
        </div>
    </div>
    <hr />

    <h2 class="mt-4 mb-2 text-xl">
        Balance: ${get_deposit_total() - get_completed_session_total() * 35} ({get_deposit_total() /
            35 -
            get_completed_session_total()} hours)
    </h2>

    <div class="flex flex-row items-start justify-start gap-x-4">
        <div class="w-1/2">
            <h2 class="mt-4 mb-2 text-xl font-bold">Deposits</h2>

            <table class="border-3 w-full">
                <thead>
                    <tr>
                        <th>Date</th>
                        <th>Amount</th>
                    </tr>
                </thead>
                <tbody>
                    {#each data.deposits as deposit}
                        <tr>
                            <td>
                                <a
                                    href={`/admin/deposit/${deposit.id}`}
                                    class="text-blue-700"
                                >
                                    {deposit.date}
                                </a>
                            </td>
                            <td>${deposit.cents / 100}</td>
                        </tr>
                    {/each}

                    <tr class="border-t-1">
                        <td>Total</td>
                        <td>${get_deposit_total()}</td>
                    </tr>
                </tbody>
            </table>
            <h2 class="mt-4 mb-2 text-xl font-bold">Future Sessions</h2>

            <table class="border-3 w-full">
                <thead>
                    <tr>
                        <th>Date</th>
                        <th>Hours</th>
                        <th></th>
                        <th></th>
                        <th></th>
                    </tr>
                </thead>
                <tbody>
                    {#each data.future_sessions as session, i}
                        <tr>
                            <td>
                                <a
                                    href={`/admin/session/${session.id}`}
                                    class="text-blue-700"
                                >
                                    {session.date}
                                </a>
                            </td>
                            <td>{session.minutes / 60}</td>
                            <td class="pl-8">
                                {#if i == 0}
                                    <a
                                        href={`/admin/utils/student/${params.id}/complete/${session.id}`}
                                    >
                                        ✅
                                    </a>
                                {:else}
                                    <span>🗆</span>
                                {/if}
                            </td>
                            <td>
                                <a
                                    href={`/admin/utils/session/${session.id}/remove/${session.index}?pagestudent=1`}
                                >
                                    ❌
                                </a>
                            </td>
                            <td class="pr-8">
                                <a
                                    href={`/admin/session/${session.id}/reschedule/${session.index}`}
                                >
                                    ⏱️
                                </a>
                            </td>
                        </tr>
                    {/each}
                </tbody>
            </table>
        </div>

        <div class="w-1/2">
            <h2 class="mt-4 mb-2 text-xl font-bold">Completed Sessions</h2>

            <table class="border-3 w-full">
                <thead>
                    <tr>
                        <th>Date</th>
                        <th>Hours</th>
                    </tr>
                </thead>
                <tbody>
                    {#each data.completed_sessions?.toSorted((a, b) => a.date.getTime() - b.date.getTime()) as session}
                        <tr
                            class={session.completed == SessionCompletion.NOSHOW
                                ? "bg-red-300"
                                : session.completed ==
                                    SessionCompletion.LATECANCEL
                                  ? "bg-blue-200"
                                  : ""}
                        >
                            <td>
                                <a
                                    href={`/admin/session/${session.id}`}
                                    class="text-blue-700"
                                >
                                    {session.date}
                                </a>
                            </td>
                            <td
                                class={session.completed ==
                                SessionCompletion.LATECANCEL
                                    ? "text-red-600 font-bold"
                                    : ""}
                            >
                                {(session.minutes /
                                    (60 * session.students.length)) *
                                    (session.completed ==
                                    SessionCompletion.LATECANCEL
                                        ? 0.5
                                        : 1)}
                            </td>
                        </tr>
                    {/each}

                    <tr class="border-t">
                        <td>Total</td>
                        <td>{get_completed_session_total()}</td>
                    </tr>
                </tbody>
            </table>
        </div>
    </div>
{:else}
    <h1>Student does not exist</h1>
{/if}

<style>
    th {
        border-bottom: 2px solid black;
    }

    td {
        text-align: center;
    }
</style>
