<script lang="ts">
    import ListString from "#lib/components/input/ListString.svelte";

    interface SessionSummaryFormProps {
        value: {
            subject: string;
            event_summary: {
                note: string;
                student: number;
            }[];
        };
        students: { id: number; name: string }[];
    }

    let { value = $bindable(), students }: SessionSummaryFormProps = $props();

    function add_new_item() {
        value.event_summary.push({
            note: "",
            student: 0,
        });
    }

    function remove_item(idx: number) {
        value.event_summary = value.event_summary.filter((_, i) => i != idx);
    }
</script>

<div class="flex flex-row justify-start items-start mt-4">
    <span class="mr-8">Subject</span>
    <input type="text" class="border-b" bind:value={value.subject} />
</div>

<div class="flex flex-row justify-start items-start mt-4">
    <span class="mr-8">Event Summary</span>
    <div class="ml-2 list-disc">
        {#each value.event_summary as _, i}
            <div class="flex flex-row justify-start items-center gap-x-2">
                <button onclick={() => remove_item(i)}>❌</button>
                {#if students.length > 1}
                    <select bind:value={value.event_summary[i].student}>
                        <option value={0}>Everyone</option>
                        {#each students as student}
                            <option value={student.id}>{student.name}</option>
                        {/each}
                    </select>
                {/if}
                <input
                    type="text"
                    class="border-b w-80"
                    bind:value={value.event_summary[i].note}
                />
            </div>
        {/each}

        <button onclick={add_new_item}>➕</button>
    </div>
</div>
