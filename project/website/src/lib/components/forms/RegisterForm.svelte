<script lang="ts">
    import { EC_SUCCESS } from "$lib/backend/utils/errorcode";
    import {
        AuthFetcher,
        FetcherWithDefaultClientSettings,
    } from "$lib/fetchers";

    let signup_code = $state("");
    let email = $state("");

    async function attempt_signin() {
        const fetcher = FetcherWithDefaultClientSettings(AuthFetcher);
        const result = await fetcher.RegisterWithSignupCode({
            body: {
                email,
                signup_code,
            },
        });

        if (EC_SUCCESS.matches(result)) {
            window.location.href = "/";
        } else {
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

    <button
        onclick={attempt_signin}
        class="
            mt-8 self-stretch py-3
            bg-indigo-400 text-white hover:bg-indigo-500 active:bg-indigo-400
            font-bold text-lg rounded-2xl
        "
    >
        Register
    </button>
</div>
