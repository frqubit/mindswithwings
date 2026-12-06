<script>
    import { SIGNIN_URL } from "$lib";
    import index_sideimg from "$lib/assets/index_sideimg.jpg";
    import solidbook_iconsvg from "$lib/assets/icons/solid_book.svg";
    import SetPasswordForm from "$lib/components/forms/SetPasswordForm.svelte";
    import { page } from "$app/state";

    let email = $derived(page.url.searchParams.get("email"));
    let session = $derived(page.url.searchParams.get("session"));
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
                Set your password<br />to continue
            </h1>

            {#if email != null}
                <SetPasswordForm {email} session={session ?? ""} />
            {/if}
        </div>
    </div>
</div>
