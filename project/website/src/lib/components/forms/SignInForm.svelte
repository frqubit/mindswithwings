<script lang="ts">
    import { SignInResult } from "$lib/backend/modules/auth/Auth.handlers";
    import {
        AuthFetcher,
        FetcherWithDefaultClientSettings,
    } from "$lib/fetchers";
    import { localUserInfo } from "$lib/utils/user_utils.svelte";

    let email = $state("");
    let password = $state("");

    let error_result = $state("");

    async function attempt_signin() {
        const fetcher = FetcherWithDefaultClientSettings(AuthFetcher);
        const result = await fetcher.SignInWithEmail({
            body: {
                email,
                password,
            },
        });

        if (result === SignInResult.SUCCESS) {
            const userinfo = await localUserInfo();
            if (userinfo.value?.is_administrator) {
                window.location.href = "/admin";
            } else {
                window.location.href = "/homepage";
            }
        } else {
            error_result = result;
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

    <div class="flex flex-col justify-start items-start self-stretch mt-4">
        <span class="block ml-3">Password</span>
        <input
            bind:value={password}
            type="password"
            class="border border-gray-400 rounded-lg self-stretch text-xl px-4 py-2"
        />
    </div>

    <span class="self-start mt-2 ml-4 text-red-700 text-sm">
        {error_result}
    </span>

    <button
        onclick={attempt_signin}
        class="
            mt-2 self-stretch py-3
            bg-indigo-400 text-white hover:bg-indigo-500 active:bg-indigo-400
            font-bold text-lg rounded-2xl
        "
    >
        Sign in
    </button>

    <div class="flex flex-row justify-center items-center text-sm mt-4">
        <span class="block pr-2 border-r">Forgot Password</span>
        <a href="/register" class="block pl-2">I have a signup code</a>
    </div>
</div>
