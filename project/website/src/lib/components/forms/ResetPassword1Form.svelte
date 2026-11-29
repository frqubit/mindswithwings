<script lang="ts">
    import { WEBSITE_URI } from "$lib";
    import { SignInResult } from "$lib/backend/modules/auth/Auth.handlers";
    import {
        AuthFetcher,
        FetcherWithDefaultClientSettings,
    } from "$lib/fetchers";
    import { EMAIL_RE } from "$lib/regex";
    import { localUserInfo } from "$lib/utils/user_utils.svelte";

    let email = $state("");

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

        if (result === null) {
            processed = true;
        } else {
            console.error("an error occurred");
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

    <button
        onclick={attempt_signin}
        disabled={!EMAIL_RE.test(email)}
        class="
            mt-2 self-stretch py-3
            bg-indigo-400 text-white hover:bg-indigo-500 active:bg-indigo-400 disabled:bg-gray-400
            font-bold text-lg rounded-2xl
        "
    >
        {#if EMAIL_RE.test(email)}
            Reset password
        {:else}
            Type a valid email
        {/if}
    </button>
</div>
