<script lang="ts">
    import { EC_SUCCESS } from "#lib/backend/utils/errorcode.ts";
    import { WEBSITE_URI } from "#lib";
    import {
        AuthFetcher,
        FetcherWithDefaultClientSettings,
    } from "#lib/fetchers.ts";
    import EnsureSingleClickBtn from "../input/EnsureSingleClickBtn.svelte";
    import { goto } from "$app/navigation";

    let signup_code = $state("");
    let email = $state("");
    let error_result = $state("");

    async function attempt_signin() {
        const fetcher = FetcherWithDefaultClientSettings(AuthFetcher);
        const result = await fetcher.RegisterWithSignupCode({
            body: {
                email,
                signup_code,
            },
        });

        if (EC_SUCCESS.matches(result)) {
            goto("/", {
                state: { msgcode: "temppassword" },
            });
        } else {
            error_result = result.repr;
            console.error(result.repr);
        }
    }
</script>

<div class="flex flex-col justify-start items-center self-stretch">
    <div class="flex flex-col justify-start items-start self-stretch">
        <span class="block ml-3">Signup Code</span>
        <input
            bind:value={signup_code}
            type="text"
            class="border border-gray-400 rounded-lg self-stretch text-xl px-4 py-2"
            oninput={(e) => {
                const input = e.target as HTMLInputElement;

                const sanitized = input.value.replace(/[^0-9]/g, "");

                input.value = sanitized;
                signup_code = sanitized;
            }}
        />
    </div>

    <div class="flex flex-col justify-start items-start self-stretch mt-2">
        <span class="block ml-3">Email</span>
        <input
            bind:value={email}
            type="text"
            class="border border-gray-400 rounded-lg self-stretch text-xl px-4 py-2"
        />
    </div>

    <span class="self-start mt-2 ml-4 text-red-700 text-sm">
        {error_result}
    </span>

    <EnsureSingleClickBtn
        onclick={attempt_signin}
        class="
            mt-4 self-stretch py-3
            bg-indigo-400 text-white hover:bg-indigo-500 active:bg-indigo-400
            font-bold text-lg rounded-2xl
        "
        text="Register"
        locked_text="..."
    />
</div>
