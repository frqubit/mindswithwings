<script lang="ts">
    import { EC_SUCCESS } from "#lib/backend/utils/errorcode.ts";
    import { WEBSITE_URI } from "#lib";
    import {
        AuthFetcher,
        FetcherWithDefaultClientSettings,
    } from "#lib/fetchers.ts";
    import EnsureSingleClickBtn from "../input/EnsureSingleClickBtn.svelte";
    import { goto } from "$app/navigation";
    import { EMAIL_RE } from "#lib/backend/utils/regexes.ts";

    interface RegisterFormProps {
        code: string;
    }

    let { code }: RegisterFormProps = $props();

    let email = $state("");
    let error_result = $state("");

    async function attempt_signin() {
        const fetcher = FetcherWithDefaultClientSettings(AuthFetcher);
        const result = await fetcher.RegisterWithSignupCode({
            body: {
                email,
                signup_code: code,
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
    <div class="flex flex-col justify-start items-start self-stretch mt-2">
        <span class="block ml-3">Email</span>
        <input
            bind:value={email}
            type="text"
            class="border border-gray-400 rounded-lg self-stretch text-xl px-4 py-2"
        />
    </div>

    <span
        class={`self-start mt-2 ml-4 ${error_result ? "text-red-700" : "text-blue-700"} text-sm`}
    >
        {error_result
            ? error_result
            : "A temporary password will be sent to your email"}
    </span>

    <EnsureSingleClickBtn
        onclick={attempt_signin}
        disabled={!EMAIL_RE.test(email)}
        class="
            mt-4 self-stretch py-3
            bg-indigo-400 text-white hover:bg-indigo-500 active:bg-indigo-400 disabled:bg-gray-400
            font-bold text-lg rounded-2xl
        "
        text={EMAIL_RE.test(email) ? "Register" : "Type a valid email"}
        locked_text="..."
    />
</div>
