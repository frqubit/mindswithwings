<script>
    import { SIGNIN_URL } from "#lib";
    import index_sideimg from "#lib/assets/index_sideimg.jpg";
    import solidbook_iconsvg from "#lib/assets/icons/solid_book.svg";
    import { EMAIL_RE } from "#lib/backend/utils/regexes.ts";
    import ResetPassword1Form from "#lib/components/forms/ResetPassword1Form.svelte";

    let processed = $state(false);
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
        <div
            class={`flex flex-col justify-center items-center flex-1 w-fit ${processed && "mx-12 md:mx-24"}`}
        >
            <img alt="book icon" src={solidbook_iconsvg} class="w-32 h-32" />

            <h1
                class="text-2xl sm:text-5xl text-center mt-8 sm:mt-14 mb-6 sm:mb-12"
            >
                {#if processed}
                    Check your email for a password reset link
                {:else}
                    Enter your email address to<br />reset your password
                {/if}
            </h1>

            {#if processed}
                <button
                    onclick={() => {
                        window.location.href = "/";
                    }}
                    class="
                        mt-2 self-stretch py-3
                        bg-indigo-400 text-white hover:bg-indigo-500 active:bg-indigo-400
                        font-bold text-lg rounded-2xl
                    "
                >
                    Back to homepage
                </button>
            {:else}
                <ResetPassword1Form bind:processed />
            {/if}
        </div>
    </div>
</div>
