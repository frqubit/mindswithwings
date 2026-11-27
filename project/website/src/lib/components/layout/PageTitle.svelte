<script module lang="ts">
    import { getContext, setContext } from "svelte";

    const SITE_NAME = "Minds With Wings";

    class TitleState {
        private format_value(val: string) {
            if (val) {
                if (val.startsWith("%")) {
                    return val.slice(1);
                } else {
                    return `${val} | ${SITE_NAME}`;
                }
            }

            return SITE_NAME;
        }

        value = $state("");
        formatted = $derived(this.format_value(this.value));
    }

    const TITLE_KEY = Symbol("Title");

    export function initTitle() {
        return setContext(TITLE_KEY, new TitleState());
    }

    export function getTitle() {
        return getContext<TitleState>(TITLE_KEY).formatted;
    }

    /**
     * Start the title with a % to avoid appending the site name
     */
    export function setTitle(title: string) {
        getContext<TitleState>(TITLE_KEY).value = title;
    }
</script>

<title>{getTitle()}</title>
