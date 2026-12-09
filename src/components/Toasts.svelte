<script lang="ts">
  import { toasts, dismissToast } from '../lib/toast';
</script>

{#if $toasts.length > 0}
  <div class="toast-stack" role="status" aria-live="polite">
    {#each $toasts as t (t.id)}
      <div class="toast {t.kind}">
        <span>{t.text}</span>
        <button type="button" on:click={() => dismissToast(t.id)} aria-label="Dismiss">&times;</button>
      </div>
    {/each}
  </div>
{/if}

<style>
  .toast-stack {
    position: fixed;
    top: 66px;
    right: 18px;
    z-index: 150;
    display: grid;
    gap: 8px;
    max-width: min(380px, calc(100vw - 24px));
  }
  .toast {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 10px 14px;
    border-radius: 10px;
    background: var(--panel);
    border: 1px solid var(--line-strong);
    box-shadow: var(--shadow-lg);
    font-size: 13px;
    font-weight: 500;
  }
  .toast.good { border-left: 4px solid var(--good); }
  .toast.warn { border-left: 4px solid var(--warn); }
  .toast.crit { border-left: 4px solid var(--crit); }
  .toast.info { border-left: 4px solid var(--accent); }
  .toast button {
    border: 0;
    background: none;
    font-size: 16px;
    cursor: pointer;
    color: var(--muted);
    padding: 0 2px;
  }
</style>
