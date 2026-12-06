<script lang="ts">
    import {
        AuthFetcher,
        FetcherWithDefaultClientSettings,
    } from "#lib/fetchers.ts";
    import { EMAIL_RE } from "#lib/backend/utils/regexes.ts";
    import EnsureSingleClickBtn from "../input/EnsureSingleClickBtn.svelte";
    import { EC_SUCCESS } from "#lib/backend/utils/errorcode.ts";

    let email = $state("");
    let error_result = $state("");

    let {
        processed = $bindable(),
    }: {
        processed: boolean;
    } = $props();

    async function attempt_signin() {
        const fetcher = FetcherWithDefaultClientSettings(AuthFetcher);

        const result = await fetcher.ForgotPasswordStep1({
            body: {
                email,
            },
        });

        if (EC_SUCCESS.matches(result)) {
            processed = true;
        } else {
            error_result = result.repr;
        }
    }
</script>

<div class="flex flex-col justify-start items-center self-stretch">
    <div class="flex flex-col justify-start items-start self-stretch">
        <span class="block ml-3">Email</span>
        <input
            bind:value={email}
            type="email"
            class="border border-gray-400 rounded-lg self-stretch text-xl px-4 py-2"
        />
    </div>

    <span class="self-start mt-2 ml-4 text-red-700 text-sm">
        {error_result}
    </span>

    <EnsureSingleClickBtn
        onclick={attempt_signin}
        disabled={!EMAIL_RE.test(email)}
        class="
            mt-2 self-stretch py-3
            bg-indigo-400 text-white hover:bg-indigo-500 active:bg-indigo-400 disabled:bg-gray-400
            font-bold text-lg rounded-2xl
        "
        text={EMAIL_RE.test(email) ? "Reset password" : "Type a valid email"}
        locked_text="..."
    />
</div>
