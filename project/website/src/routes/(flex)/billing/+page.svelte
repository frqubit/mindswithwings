<script lang="ts">
    import { C_MYSELF } from "$lib/backend/utils/constants";
    import Footer from "$lib/components/layout/Footer.svelte";
    import Header from "$lib/components/layout/Header.svelte";
    import {
        FetcherWithDefaultClientSettings,
        ClientFetcher,
        SessionFetcher,
    } from "$lib/fetchers";
    import { cents_to_dollar_string } from "$lib/utils/display_utils";
    import { ClientPromise } from "$lib/utils/promise_utils";
    import {
        get_next_month,
        month_string_from_getMonth,
        shortdate_string_from_date,
    } from "$lib/utils/time_utils";
    import { localUserInfo } from "$lib/utils/user_utils.svelte";
    import { setTitle } from "$lib/components/layout/PageTitle.svelte";

    const userInfoPromise = localUserInfo();

    const pastInvoicesPromise = new ClientPromise(async () => {
        const fetcher = FetcherWithDefaultClientSettings(ClientFetcher);
        const invoices = await fetcher.FindAllDepositsOf({
            params: { id: C_MYSELF },
        });

        return invoices.toReversed();
    }).else([]);

    const balancePromise = new ClientPromise(async () => {
        const fetcher = FetcherWithDefaultClientSettings(ClientFetcher);
        const balance = await fetcher.GetBalanceOf({
            params: { id: C_MYSELF },
        });

        return balance;
    }).else(0);

    const nextInvoicePromise = new ClientPromise(async () => {
        const fetcher = FetcherWithDefaultClientSettings(ClientFetcher);
        const charges = await fetcher.GetNextInvoiceOf({
            params: { id: C_MYSELF },
        });

        return charges;
    }).else(null);

    let showInvoiceDetails = $state(false);

    setTitle("Billing");
</script>

<Header />
<div
    class="relative flex flex-col md:flex-row justify-start items-start w-full mt-8 px-8"
>
    {#await balancePromise.resolver}
        <span class="text-6xl sm:text-7xl font-bold">$...</span>
    {:then balance}
        <span class="text-6xl sm:text-7xl font-bold">
            {cents_to_dollar_string(balance)}
        </span>
    {/await}

    <div
        class="contents md:flex flex-col justify-start items-start w-1/2 ml-auto"
    >
        <span class="text-xl sm:text-2xl font-light">
            {#await nextInvoicePromise.resolver}
                Next invoice on ...
            {:then nextInvoice}
                {#if nextInvoice == null}
                    No invoice calculated
                {:else}
                    Next invoice on
                    {month_string_from_getMonth(nextInvoice?.month_number)} 1st
                {/if}
            {/await}
        </span>
        <span class="text-xl sm:text-2xl font-light">
            {#await nextInvoicePromise.resolver}
                Estimated: ...
            {:then nextInvoice}
                {#if nextInvoice != null}
                    Estimated: {cents_to_dollar_string(
                        nextInvoice.charges.reduce(
                            (agg, next) => agg + next.cents,
                            0,
                        ),
                    )}
                {/if}
            {/await}
        </span>
        {#await nextInvoicePromise.resolver then nextInvoice}
            <button
                class="text-blue-500 hover:text-blue-700 active:text-blue-500 select-none"
                onclick={() => (showInvoiceDetails = !showInvoiceDetails)}
            >
                {showInvoiceDetails ? "Hide Details" : "Show Details"}
            </button>
        {/await}
    </div>
</div>

<div class="mt-8 px-8 self-stretch">
    <span class="text-2xl lg:text-4xl">
        {showInvoiceDetails ? "Next Invoice Details" : "Past Invoices"}
    </span>
    <hr />

    {#if showInvoiceDetails}
        {#await nextInvoicePromise.resolver then nextInvoice}
            <div
                class="lg:grid grid-cols-4 gap-y-4 mt-2 lg:mt-4 text-base lg:text-2xl mb-10"
            >
                {#if nextInvoice != null}
                    {#each nextInvoice.charges as charge, i}
                        <!-- <div
                        class="flex flex-row justify-between items-start mx-4 text-2xl w-full"
                    > -->
                        <span class="text-lg sm:text-2xl w-full text-start">
                            {charge.name}
                        </span>
                        <div
                            class="flex flex-row justify-start items-center w-full lg:contents"
                        >
                            <div
                                class="flex flex-row-reverse justify-start items-start lg:contents"
                            >
                                <span class="text-end">
                                    {charge.date.toLocaleDateString()}
                                </span>
                                {#if charge.student_name != ""}
                                    <span class="mr-1 text-md lg:hidden">
                                        ,
                                    </span>
                                {/if}
                                <span class="text-end">
                                    {charge.student_name}
                                </span>
                            </div>
                            <span class="ml-auto lg:md-none block">
                                {cents_to_dollar_string(charge.cents)}
                            </span>
                        </div>
                        <hr
                            class={`${i == nextInvoice.charges.length - 1 ? "invisible" : ""} w-full border-dashed my-2 lg:hidden`}
                        />
                    {/each}
                    <div
                        class="
                            flex flex-row justify-between items-center w-full lg:contents
                            my-4 lg:m-0
                        "
                    >
                        <span class="col-start-3 font-bold text-end">
                            Total
                        </span>
                        <span class="block font-bold text-end">
                            {cents_to_dollar_string(
                                nextInvoice?.charges.reduce(
                                    (agg, next) => agg + next.cents,
                                    0,
                                ) || 0,
                            )}
                        </span>
                    </div>
                {/if}
            </div>
        {/await}
    {:else}
        {#await pastInvoicesPromise.resolver then pastInvoices}
            {#each pastInvoices as invoice}
                <div
                    class="flex flex-row justify-start items-start text-xl md:text-2xl mt-4"
                >
                    <span>
                        {shortdate_string_from_date(invoice.date, true)}
                    </span>
                    <span class="ml-auto">
                        {cents_to_dollar_string(invoice.cents)}
                    </span>
                </div>
            {/each}
        {/await}
    {/if}
</div>
<Footer />

<style>
    /*.invoice-grid > span:not(:nth-child(4n + 1)):not {
        text-align: end;
    }*/
</style>
