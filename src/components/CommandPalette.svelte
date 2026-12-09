<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { commandPaletteOpen, go } from '../lib/stores';
  import { QUICK_PAGES } from '../lib/nav';
  import Icon from './Icon.svelte';

  let query = '';
  let activeIdx = 0;
  let inputEl: HTMLInputElement | undefined;

  $: results = QUICK_PAGES.filter((p) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      p.label.toLowerCase().includes(q) ||
      p.cat.toLowerCase().includes(q) ||
      p.keywords.toLowerCase().includes(q)
    );
  }).slice(0, 14);

  $: if (activeIdx >= results.length) activeIdx = 0;
  $: if ($commandPaletteOpen) {
    setTimeout(() => inputEl?.focus(), 10);
  }

  function close() {
    commandPaletteOpen.set(false);
    query = '';
    activeIdx = 0;
  }

  function pick(item: (typeof QUICK_PAGES)[number]) {
    go(item.id, item.tab);
    close();
  }

  function onKey(e: KeyboardEvent) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      commandPaletteOpen.update((v) => !v);
      return;
    }
    if (!$commandPaletteOpen) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      activeIdx = (activeIdx + 1) % Math.max(1, results.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      activeIdx = (activeIdx - 1 + Math.max(1, results.length)) % Math.max(1, results.length);
    } else if (e.key === 'Enter' && results[activeIdx]) {
      e.preventDefault();
      pick(results[activeIdx]);
    }
  }

  onMount(() => window.addEventListener('keydown', onKey));
  onDestroy(() => window.removeEventListener('keydown', onKey));
</script>

{#if $commandPaletteOpen}
  <div class="overlay" style="place-items:start center;padding-top:10vh" on:click={close} role="presentation">
    <div class="modal" style="width:min(580px,95vw)" on:click|stopPropagation role="dialog" aria-label="Quick Jump">
      <div style="display:flex;align-items:center;gap:10px;padding:12px 16px;border-bottom:1px solid var(--line)">
        <Icon name="search" size={17} />
        <input
          bind:this={inputEl}
          bind:value={query}
          type="text"
          placeholder="Jump to any LuCI tab, setting, or tool (e.g. pppoe, 802.11r, cake, cron, adguard)…"
          style="border:0;background:none;flex:1;outline:none;font-size:14px"
        />
        <span class="kbd">ESC</span>
      </div>
      <div style="max-height:52vh;overflow-y:auto;padding:8px">
        {#if results.length === 0}
          <div class="muted" style="padding:24px;text-align:center">No matching tab or setting.</div>
        {:else}
          {#each results as item, i}
            <button
              type="button"
              class="cmd-row"
              class:active={i === activeIdx}
              on:click={() => pick(item)}
            >
              <span style="font-weight:600">{item.label}</span>
              <span class="tag">{item.cat}</span>
            </button>
          {/each}
        {/if}
      </div>
    </div>
  </div>
{/if}

<style>
  .cmd-row {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 9px 12px;
    border-radius: 8px;
    border: 0;
    background: transparent;
    text-align: left;
    cursor: pointer;
    font-size: 13px;
  }
  .cmd-row:hover, .cmd-row.active {
    background: var(--accent-soft);
    color: var(--accent);
  }
</style>
