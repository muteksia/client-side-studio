<script lang="ts">
  import iconSearchPng from "../assets/icon-search.png";

  type Folder = {
    id: string;
    name: string;
    path: string;
    active: boolean;
    handle: FileSystemDirectoryHandle;
  };

  // Must match the row height class (h-8 = 32px)
  const ROW_HEIGHT = 32;

  let folders = $state<Folder[]>([]);
  let query = $state("");
  let addError = $state("");
  let copiedId = $state<string | null>(null);

  // Drag state
  let dragId = $state<string | null>(null);
  let dragStartY = $state(0);
  let dragOffset = $state(0);
  let dragStartIndex = $state(0);
  let dragTargetIndex = $state(0);

  // Derived values
  const activeCount = $derived(folders.filter((f) => f.active).length);

  const visibleFolders = $derived(
    folders.filter((f) =>
      f.name.toLowerCase().includes(query.trim().toLowerCase()),
    ),
  );

  // Open a folder picker, validate the folder, and add it to the list
  async function addFolder() {
    addError = "";

    if (!("showDirectoryPicker" in window)) {
      addError = "This browser does not support folder selection.";
      return;
    }

    let handle: FileSystemDirectoryHandle;
    try {
      handle = await window.showDirectoryPicker();
    } catch (err) {
      // User cancelled the picker, nothing to report
      if (err instanceof DOMException && err.name === "AbortError") return;
      addError = "Failed to open folder.";
      return;
    }

    // Folder must contain manifest.json at its root
    try {
      await handle.getFileHandle("manifest.json");
    } catch {
      addError = `"${handle.name}" does not contain manifest.json.`;
      return;
    }

    // Reject folders already in the list
    for (const folder of folders) {
      if (await folder.handle.isSameEntry(handle)) {
        addError = "This folder is already in the list.";
        return;
      }
    }

    folders = [
      ...folders,
      {
        id: crypto.randomUUID(),
        name: handle.name,
        // Browsers do not expose absolute paths, so the folder name is used
        path: handle.name,
        active: false,
        handle,
      },
    ];
  }

  // Remove a folder by id
  function removeFolder(id: string) {
    folders = folders.filter((f) => f.id !== id);
  }

  // Toggle active state of a folder
  function toggleActive(id: string) {
    folders = folders.map((f) =>
      f.id === id ? { ...f, active: !f.active } : f,
    );
  }

  // Copy the folder path to clipboard and show a short confirmation
  async function copyPath(folder: Folder) {
    try {
      await navigator.clipboard.writeText(folder.path);
      copiedId = folder.id;
      setTimeout(() => {
        if (copiedId === folder.id) copiedId = null;
      }, 1500);
    } catch {
      addError = "Failed to copy path.";
    }
  }

  // Svelte attachment: scroll the inner text left on hover when it overflows
  function marquee(container: HTMLElement) {
    const text = container.firstElementChild as HTMLElement;
    let animation: Animation | null = null;

    const start = () => {
      const overflow = text.scrollWidth - container.clientWidth;
      if (overflow <= 0) return;

      animation?.cancel();
      animation = text.animate(
        [
          { transform: "translateX(0)" },
          { transform: `translateX(-${overflow}px)` },
        ],
        {
          duration: Math.min(overflow * 25, 6000),
          delay: 400,
          fill: "forwards",
          easing: "linear",
        },
      );
    };

    // Reset to the start position when the pointer leaves
    const stop = () => {
      animation?.cancel();
      animation = null;
    };

    container.addEventListener("mouseenter", start);
    container.addEventListener("mouseleave", stop);

    // Cleanup runs when the attachment is removed
    return () => {
      container.removeEventListener("mouseenter", start);
      container.removeEventListener("mouseleave", stop);
      animation?.cancel();
    };
  }

  // Start dragging a row (disabled while searching, since indexes would not match)
  function onDragStart(e: PointerEvent, id: string) {
    if (query.trim()) return;

    const handle = e.currentTarget as HTMLElement;
    handle.setPointerCapture(e.pointerId);

    dragId = id;
    dragStartY = e.clientY;
    dragOffset = 0;
    dragStartIndex = folders.findIndex((f) => f.id === id);
    dragTargetIndex = dragStartIndex;
  }

  // Update the dragged row offset and the target index while moving
  function onDragMove(e: PointerEvent) {
    if (!dragId) return;

    dragOffset = e.clientY - dragStartY;

    const steps = Math.round(dragOffset / ROW_HEIGHT);
    dragTargetIndex = Math.min(
      Math.max(dragStartIndex + steps, 0),
      folders.length - 1,
    );
  }

  // Commit the new order and reset drag state
  function onDragEnd() {
    if (!dragId) return;

    if (dragTargetIndex !== dragStartIndex) {
      const next = [...folders];
      const [moved] = next.splice(dragStartIndex, 1);
      next.splice(dragTargetIndex, 0, moved);
      folders = next;
    }

    dragId = null;
    dragOffset = 0;
  }

  // Compute the translateY offset for each row while dragging
  function rowOffset(index: number): number {
    if (!dragId) return 0;

    // Dragged row follows the cursor
    if (index === dragStartIndex) return dragOffset;

    // Rows between the old and new position shift to make space
    if (dragStartIndex < index && index <= dragTargetIndex) return -ROW_HEIGHT;
    if (dragTargetIndex <= index && index < dragStartIndex) return ROW_HEIGHT;

    return 0;
  }
</script>

<main
  class="flex h-100 w-100 flex-col overflow-hidden border border-[#4d4b56] bg-[#26262b] text-white"
>
  <!-- Header: title and add button -->
  <header class="flex items-center justify-between px-4 py-3">
    <h1 class="text-sm font-medium leading-none">Folders</h1>
    <button
      class="flex h-6.5 w-6.5 shrink-0 items-center justify-center rounded border border-[#4d4b56] text-white hover:bg-[#33333a] hover:cursor-pointer"
      aria-label="Add folder"
      onclick={addFolder}
    >
      <svg
        class="h-3.5 w-3.5 fill-none stroke-current stroke-2"
        viewBox="0 0 24 24"
        stroke-linecap="round"
        aria-hidden="true"
      >
        <path d="M12 5v14M5 12h14" />
      </svg>
    </button>
  </header>

  <section
    class="flex min-h-0 flex-1 flex-col gap-3 border-y border-[#4d4b56] px-4 py-3"
  >
    <!-- Validation or picker error message -->
    {#if addError}
      <p class="text-[11px] text-[#dd7c7c]">{addError}</p>
    {/if}

    <!-- Search input -->
    <label
      class="flex h-8 cursor-text items-center gap-2 rounded-md border border-[#4d4b56] px-2"
    >
      <img src={iconSearchPng} alt="" class="h-3.5 w-3.5 shrink-0" />
      <input
        type="text"
        placeholder="Search folders..."
        bind:value={query}
        class="min-w-0 flex-1 bg-transparent text-xs text-white placeholder:text-[#9a999e] focus:outline-none"
      />
    </label>

    <!-- Folder list -->
    <ul
      class="min-h-0 flex-1 overflow-y-auto rounded-md border border-[#4d4b56] p-1"
    >
      {#each visibleFolders as folder, index (folder.id)}
        <li
          class="relative flex h-8 items-center gap-2 px-2 {dragId === folder.id
            ? 'z-10 bg-[#33333a]'
            : 'transition-transform duration-150'}"
          style="transform: translateY({rowOffset(index)}px)"
        >
          <!-- Drag handle: grab this to reorder -->
          <span
            class="flex h-5 w-4 shrink-0 cursor-grab touch-none items-center justify-center text-[#9a999e] active:cursor-grabbing"
            role="button"
            tabindex="-1"
            aria-label="Drag folder"
            onpointerdown={(e) => onDragStart(e, folder.id)}
            onpointermove={onDragMove}
            onpointerup={onDragEnd}
            onpointercancel={onDragEnd}
          >
            <svg
              class="h-3.5 w-3.5 fill-none stroke-current stroke-2"
              viewBox="0 0 24 24"
              stroke-linecap="round"
              aria-hidden="true"
            >
              <path d="M4 9h16M4 15h16" />
            </svg>
          </span>

          <!-- Active toggle -->
          <label
            class="flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded-sm border border-[#4d4b56]"
          >
            <input
              type="checkbox"
              checked={folder.active}
              onchange={() => toggleActive(folder.id)}
              class="sr-only"
            />
            {#if folder.active}
              <svg
                class="h-2.5 w-2.5 fill-none stroke-current stroke-2 text-[#bcbdc2]"
                viewBox="0 0 24 24"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            {/if}
          </label>

          <!-- Folder icon -->
          <svg
            class="h-4 w-4 shrink-0 fill-[#c0c0c5]"
            viewBox="0 0 1024 1024"
            aria-hidden="true"
          >
            <path
              d="M0 395.597 L1024 395.597 L1024 814.318 C1024 892.345 960.747 955.597 882.721 955.597 L141.279 955.597 C63.253 955.597 0 892.345 0 814.318 Z"
            />
            <path
              d="M141.279 68.403 L370.727 68.403 C448.254 68.403 511.298 130.879 512 208.403 L512 208.403 L884 208.403 C961.32 208.403 1024 271.083 1024 348.403 L1024 348.403 L0 348.403 L0 209.682 C0 131.655 63.253 68.403 141.279 68.403 Z"
            />
          </svg>

          <!-- Path: hover to scroll, click to copy -->
          <button
            type="button"
            {@attach marquee}
            onclick={() => copyPath(folder)}
            title="Click to copy path"
            class="min-w-0 flex-1 overflow-hidden text-left text-xs {folder.active
              ? 'text-white'
              : 'text-[#9a999e] line-through'}"
          >
            <span
              class="inline-block whitespace-nowrap {copiedId === folder.id
                ? 'text-[#bcbdc2]'
                : ''}"
            >
              {copiedId === folder.id ? "Copied!" : folder.path}
            </span>
          </button>

          <!-- Remove button -->
          <button
            class="flex h-5 w-5 shrink-0 items-center justify-center rounded-[3px] border border-[#673e42] bg-[#4c2f2f] text-[#dd7c7c] hover:bg-[#5a3838] hover:cursor-pointer"
            aria-label="Remove folder"
            onclick={() => removeFolder(folder.id)}
          >
            <svg
              class="h-2.5 w-2.5 fill-none stroke-current stroke-2"
              viewBox="0 0 24 24"
              stroke-linecap="round"
              aria-hidden="true"
            >
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </li>
      {:else}
        <li class="flex h-8 items-center justify-center text-xs text-[#9a999e]">
          {folders.length === 0 ? "No folders yet" : "No folders found"}
        </li>
      {/each}
    </ul>
  </section>

  <!-- Footer: folder count summary -->
  <footer class="px-4 py-3">
    <p class="text-[11px] text-[#9a999e]">
      Total folders: {folders.length} ({activeCount} active)
    </p>
  </footer>
</main>
