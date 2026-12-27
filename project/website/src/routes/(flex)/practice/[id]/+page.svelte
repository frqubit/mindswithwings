<script lang="ts">
    import Header from "#lib/components/layout/Header.svelte";
    import Footer from "#lib/components/layout/Footer.svelte";
    import PracticeProblem from "./PracticeProblem.svelte";
    import { page } from "$app/state";

    const practiceId = $derived(+page.params.id);
</script>

<Header />
<!-- <div
    class="
        flex flex-row justify-start items-center
        mt-24 ml-24
        text-lg
    "
>
    <p>Simplify.</p>
</div>-->
<PracticeProblem id={practiceId} />
<Footer />
