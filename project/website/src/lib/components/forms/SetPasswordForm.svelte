<script lang="ts">
    import { WEBSITE_URI } from "#lib";
    import {
        EC_EXPIRED_SESSION,
        EC_SUCCESS,
    } from "#lib/backend/utils/errorcode.ts";
    import {
        AuthFetcher,
        FetcherWithDefaultClientSettings,
    } from "#lib/fetchers.ts";
    import { localUserInfo } from "#lib/utils/user_utils.svelte.ts";
    import EnsureSingleClickBtn from "../input/EnsureSingleClickBtn.svelte";

    interface SetPasswordFormProps {
        email: string;
        session: string;
    }
    let { email, session }: SetPasswordFormProps = $props();

    let password1 = $state("");
    let password2 = $state("");

    let error_result = $state("");
    let password_error = $state("");

    let password_valid = $state(false);

    function check_password_valid(password: string) {
        if (password.length < 8) {
            password_valid = false;
            password_error = "Password too short";
            return;
        }

        if (!/[A-Z]/.test(password)) {
            password_valid = false;
            password_error = "Password needs a capital letter";
            return;
        }

        if (!/[a-z]/.test(password)) {
            password_valid = false;
            password_error = "Password needs a lowercase letter";
            return;
        }

        if (!/[0-9]/.test(password)) {
            password_valid = false;
            password_error = "Password needs a digit";
            return;
        }

        if (!/[$^*.[\]{}()\?\-"!@#%&\/\\,><':;\|_~`+=]/.test(password)) {
            password_valid = false;
            password_error = "Password needs a special character";
            return;
        }

        password_valid = true;
        password_error = "";
    }

    async function attempt_signin() {
        const fetcher = FetcherWithDefaultClientSettings(AuthFetcher);
        const result = await fetcher.SetPassword({
            body: {
                email,
                new_password: password1,
                session,
            },
        });

        if (EC_SUCCESS.matches(result)) {
            const userinfo = await localUserInfo();
            if (userinfo.value?.is_administrator) {
                window.location.href = "/admin";
            } else {
                window.location.href = "/homepage";
            }
        } else if (EC_EXPIRED_SESSION.matches(result)) {
            const new_url = new URL("/", WEBSITE_URI);
            new_url.search = new URLSearchParams({
                perr: "Your session has expired, please sign in again",
            }).toString();

            window.location.href = new_url.toString();
        } else {
            error_result = result.repr;
        }
    }
</script>

<div class="flex flex-col justify-start items-center self-stretch">
    <div class="flex flex-col justify-start items-start self-stretch">
        <div
            class="flex self-stretch flex-col sm:flex-row justify-start sm:justify-between items-start sm:items-center"
        >
            <span class={`block ml-3 ${password_error && "text-red-700"}`}>
                {password_error == "" ? "New password" : password_error}
            </span>
        </div>
        <input
            bind:value={password1}
            type="text"
            class={`border ${password_valid ? "border-gray-400 focus:outline-none" : "bg-red-200 border-red-500 focus:outline-none"} rounded-lg self-stretch text-xl px-4 py-2`}
            oninput={(e) => {
                const input = e.target as HTMLInputElement;
                check_password_valid(input.value);
            }}
        />
    </div>

    <div class="flex flex-col justify-start items-start self-stretch mt-4">
        <span class="block ml-3">Confirm new password</span>
        <input
            bind:value={password2}
            type="text"
            class="border border-gray-400 rounded-lg self-stretch text-xl px-4 py-2"
        />
    </div>

    <span class="self-start mt-2 ml-4 text-red-700 text-sm">
        {error_result}
    </span>

    <EnsureSingleClickBtn
        onclick={attempt_signin}
        disabled={password1 != password2 || password1 == ""}
        class="
            mt-2 self-stretch py-3
            bg-indigo-400 disabled:bg-gray-400 text-white hover:bg-indigo-500 active:bg-indigo-400
            font-bold text-lg rounded-2xl
        "
        text={password1 != password2
            ? "Passwords don't match!"
            : "Change password"}
        locked_text="..."
    />
</div>
