<script lang="ts">
    import { WEBSITE_URI } from "#lib";
    import {
        EC_PASSWORD_RESET_REQUIRED,
        EC_SUCCESS,
    } from "#lib/backend/utils/errorcode.ts";
    import {
        AuthFetcher,
        FetcherWithDefaultClientSettings,
    } from "#lib/fetchers.ts";
    import { EMAIL_RE } from "#lib/backend/utils/regexes.ts";
    import { localUserInfo } from "#lib/utils/user_utils.svelte.ts";
    import EnsureSingleClickBtn from "../input/EnsureSingleClickBtn.svelte";
    import { goto } from "$app/navigation";

    let email = $state("");
    let password = $state("");

    let button_text = $state("Sign in");

    let error_result = $state("");

    async function attempt_signin() {
        const fetcher = FetcherWithDefaultClientSettings(AuthFetcher);

        button_text = ".";

        const dotdotdot = setInterval(() => {
            button_text = ".".repeat(
                button_text.length == 3 ? 1 : button_text.length + 1,
            );
        }, 500);

        const sendSomewhereIfNotFulfilled = setTimeout(() => {
            clearInterval(dotdotdot);
            goto("/", {
                state: { msgcode: "timedout" },
                refreshAll: true,
            });

            button_text = "Sign in";
        }, 3500);

        const output = await fetcher.SignInWithEmail({
            body: {
                email,
                password,
            },
        });

        if (EC_PASSWORD_RESET_REQUIRED.matches(output)) {
            clearTimeout(sendSomewhereIfNotFulfilled);
            clearInterval(dotdotdot);
            const new_url = new URL("/set_password", WEBSITE_URI);
            new_url.search = new URLSearchParams({
                email,
                session: output.state,
            }).toString();

            window.location.href = new_url.toString();
        }

        if (EC_SUCCESS.matches(output)) {
            const userinfo = await localUserInfo();
            clearTimeout(sendSomewhereIfNotFulfilled);
            clearInterval(dotdotdot);
            if (userinfo.value?.is_administrator) {
                window.location.href = "/admin";
            } else {
                window.location.href = "/homepage";
            }
        } else {
            clearTimeout(sendSomewhereIfNotFulfilled);
            clearInterval(dotdotdot);
            error_result = output.repr;
            button_text = "Sign in";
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

    <EnsureSingleClickBtn
        onclick={attempt_signin}
        disabled={!EMAIL_RE.test(email)}
        class="
            mt-2 self-stretch py-3
            bg-indigo-400 text-white hover:bg-indigo-500 active:bg-indigo-400 disabled:bg-gray-400
            font-bold text-lg rounded-2xl
        "
        text={button_text}
        locked_text="..."
    />

    <div class="flex flex-row justify-center items-center text-sm mt-4">
        <a href="/forgot_password" class="block"> Forgot Password </a>
    </div>
</div>
