<script lang="ts">
    import { SIGNIN_URL } from "#lib";
    import index_sideimg from "#lib/assets/index_sideimg.jpg";
    import solidbook_iconsvg from "#lib/assets/icons/solid_book.svg";
    import SignInForm from "#lib/components/forms/SignInForm.svelte";
    import { page } from "$app/state";

    const MESSAGES: Record<string, { text: string; is_err: boolean }> = {
        sessionexpired: {
            text: "Your session has expired, please sign in again",
            is_err: true,
        },
        temppassword: {
            text: "A temporary password has been sent to your email",
            is_err: false,
        },
        timedout: {
            text: "Signing in took too long, please try again later",
            is_err: true,
        },
    };

    let msgcode = $derived(page.state.msgcode);

    let message = $derived(
        msgcode ? (MESSAGES[msgcode] ?? undefined) : undefined,
    );
</script>

<div
    class="flex flex-col lg:flex-row justify-start items-start flex-1 self-stretch max-h-screen select-none"
>
    <img
        src={index_sideimg}
        class="object-cover flex-1 self-stretch bg-gray-500 hidden lg:block"
        alt="library front page"
    />
    <div
        class="flex flex-col justify-center items-center flex-2 lg:flex-1 self-stretch"
    >
        <div class="flex flex-col justify-center items-center flex-1 w-fit">
            <img alt="book icon" src={solidbook_iconsvg} class="w-32 h-32" />
            <h1
                class="text-2xl sm:text-5xl text-center mt-8 sm:mt-14 mb-6 sm:mb-12"
            >
                Check your child's<br />tutoring progress here
            </h1>

            <span
                class={`self-start mb-1 ml-3 ${message?.is_err ? "text-red-700" : "text-blue-700"} text-sm`}
            >
                {message?.text}
            </span>
            <SignInForm />
        </div>
    </div>
</div>
