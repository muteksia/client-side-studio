<script lang="ts">
  import { onMount } from "svelte";
  import type SavedData from "../lib/saveddata";

  let url = $state("");
  let html = $state("");
  let css = $state("");
  let js = $state("");

  onMount(async () => {
    const { savedData } = (await chrome.storage.local.get("savedData")) as {
      savedData?: SavedData;
    };

    if (savedData) {
      url = savedData.url ?? "";
      html = savedData.html ?? "";
      css = savedData.css ?? "";
      js = savedData.js ?? "";
    }
  });

  async function save() {
    const data: SavedData = { url, html, css, js };
    await chrome.storage.local.set({ savedData: data });
    alert("Saved!");
  }
</script>

<main class="w-105 p-4 space-y-3 bg-white text-gray-900">
  <h1 class="text-lg font-semibold">Client Side Studio</h1>

  <input
    class="w-full border rounded px-2 py-1"
    placeholder="URL target"
    bind:value={url}
  />
  <textarea
    class="w-full border rounded px-2 py-1 font-mono text-sm"
    rows="4"
    placeholder="HTML"
    bind:value={html}></textarea>
  <textarea
    class="w-full border rounded px-2 py-1 font-mono text-sm"
    rows="4"
    placeholder="CSS"
    bind:value={css}></textarea>
  <textarea
    class="w-full border rounded px-2 py-1 font-mono text-sm"
    rows="4"
    placeholder="JS"
    bind:value={js}></textarea>

  <button
    class="w-full bg-blue-600 text-white rounded py-2 hover:bg-blue-700"
    onclick={save}
  >
    Save
  </button>
</main>
