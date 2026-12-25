<script lang="ts">
  import { stagedList, changesError, refreshChanges, revertAllChanges } from '../lib/unsaved';
  import { applyWithRollback } from '../lib/confirm';
  import { toast } from '../lib/toast';

  let showDiff = false;
  let busy = false;

  async function onRevert() {
    busy = true;
    await revertAllChanges();
    busy = false;
    showDiff = false;
    toast('Reverted all pending UCI changes.', 'info');
  }

  async function onApply() {
    busy = true;
    const ok = await applyWithRollback(`${$stagedList.length} pending UCI changes`, 90);
    busy = false;
    if (ok) showDiff = false;
  }
</script>

{#if $changesError && $stagedList.length === 0}
  <div class="changes-bar" role="status" aria-label="Could not check pending UCI changes">
    <span class="tag warn">Could not check pending changes</span>
    <button type="button" class="btn sm" style="background:transparent;color:inherit;border-color:rgba(255,255,255,0.28)" on:click={() => refreshChanges()}>
      Retry
    </button>
  </div>
{:else if $stagedList.length > 0}
  <div class="changes-bar" role="region" aria-label="Pending UCI changes">
    <span class="tag accent">{$stagedList.length} staged UCI {$stagedList.length === 1 ? 'change' : 'changes'}</span>
    <button type="button" class="btn sm" style="background:transparent;color:inherit;border-color:rgba(255,255,255,0.28)" on:click={() => (showDiff = true)}>
      Review Diff
    </button>
    <button type="button" class="btn sm" style="background:transparent;color:#fca5a5;border-color:rgba(252,165,165,0.35)" on:click={onRevert} disabled={busy}>
      Discard
    </button>
    <button type="button" class="btn sm primary" on:click={onApply} disabled={busy}>
      Apply &amp; Verify (90s Rollback)
    </button>
  </div>
{/if}

{#if showDiff}
  <div class="overlay" on:click={() => (showDiff = false)} role="presentation">
    <div class="modal" on:click|stopPropagation role="dialog" aria-label="Pending UCI Diff">
      <div class="modal-h">
        <h3>Pending UCI Configuration Changes</h3>
        <button type="button" class="btn ghost sm" on:click={() => (showDiff = false)}>Close</button>
      </div>
      <div class="modal-b">
        <p class="muted" style="margin-top:0">
          uPanel stages changes via OpenWrt <code>uci</code> and applies them using timed rollback (<code>uci apply</code>).
          If the router becomes unreachable, changes revert automatically after 90 seconds.
        </p>
        <div class="tbl-wrap">
          <table class="tbl">
            <thead>
              <tr><th>Config</th><th>Op</th><th>Section</th><th>Option</th><th>Value</th></tr>
            </thead>
            <tbody>
              {#each $stagedList as c}
                <tr>
                  <td class="mono"><b>{c.config}</b></td>
                  <td><span class="tag {c.op === 'remove' ? 'crit' : c.op === 'add' ? 'good' : 'accent'}">{c.op}</span></td>
                  <td class="mono">{c.section}</td>
                  <td class="mono">{c.option ?? '—'}</td>
                  <td class="mono">{c.value !== undefined ? JSON.stringify(c.value) : '—'}</td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      </div>
      <div class="modal-f">
        <button type="button" class="btn" on:click={onRevert} disabled={busy}>Discard All</button>
        <button type="button" class="btn primary" on:click={onApply} disabled={busy}>Apply with 90s Auto-Rollback</button>
      </div>
    </div>
  </div>
{/if}
