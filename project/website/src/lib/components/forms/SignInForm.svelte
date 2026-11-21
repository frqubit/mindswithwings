<script lang="ts">
    import {
        AuthFetcher,
        FetcherWithDefaultClientSettings,
    } from "$lib/fetchers";
    import { localUserInfo } from "$lib/utils/user_utils.svelte";

    let email = $state("");
    let password = $state("");

    async function attempt_signin() {
        const fetcher = FetcherWithDefaultClientSettings(AuthFetcher);
        const result = await fetcher.SignInWithEmail({
            body: {
                email,
                password,
            },
        });

        if (result === null) {
            const userinfo = await localUserInfo();
            if (userinfo.value?.is_administrator) {
                window.location.href = "/admin";
            } else {
                window.location.href = "/homepage";
            }
        } else {
            console.error(result.message);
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

    <button
        onclick={attempt_signin}
        class="
            mt-4 self-stretch py-3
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
