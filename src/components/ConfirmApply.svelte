<script lang="ts">
  import { rollbackState, confirmApply, manualRollback } from '../lib/confirm';
</script>

{#if $rollbackState?.active}
  <div class="overlay" role="dialog" aria-label="Confirm applied changes">
    <div class="modal" style="width:min(480px,95vw)">
      <div class="modal-h">
        <h3>Anti-Lockout Verification</h3>
        {#if $rollbackState.status === 'counting'}
          <span class="tag warn">{$rollbackState.secondsLeft}s remaining</span>
        {/if}
      </div>
      <div class="modal-b">
        {#if $rollbackState.status === 'counting'}
          <p style="margin-top:0">
            Applied <b>{$rollbackState.label}</b>. Confirm you can still reach the router before the timer expires,
            otherwise OpenWrt will automatically revert to the previous safe configuration.
          </p>
          <div class="bar" style="margin:12px 0">
            <i style="width:{Math.round(($rollbackState.secondsLeft / $rollbackState.totalSeconds) * 100)}%"></i>
          </div>
        {:else if $rollbackState.status === 'confirming'}
          <p>Confirming configuration with router…</p>
        {:else if $rollbackState.status === 'confirmed'}
          <div class="banner info" style="margin-bottom:0">Configuration confirmed and saved permanently.</div>
        {:else if $rollbackState.status === 'reverted'}
          <div class="banner warn" style="margin-bottom:0">Changes were rolled back to the previous configuration.</div>
        {:else if $rollbackState.status === 'error'}
          <div class="banner crit" style="margin-bottom:0">{$rollbackState.errorText || 'Confirmation failed'}</div>
        {/if}
      </div>
      {#if $rollbackState.status === 'counting' || $rollbackState.status === 'error'}
        <div class="modal-f">
          <button type="button" class="btn" on:click={manualRollback}>Rollback Now</button>
          <button type="button" class="btn primary" on:click={confirmApply}>Keep Changes (Confirm)</button>
        </div>
      {/if}
    </div>
  </div>
{/if}
