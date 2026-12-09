<script lang="ts">
  import { isMockMode, login } from '../lib/ubus';
  import { toast } from '../lib/toast';

  let username = 'root';
  let password = '';
  let loading = false;
  let error = '';

  async function submit() {
    error = '';
    loading = true;
    try {
      await login(username.trim() || 'root', password);
      toast('Signed in to JIDU Router uPanel.', 'good');
    } catch (err: any) {
      error = err?.message || 'Invalid router credentials';
    } finally {
      loading = false;
    }
  }
</script>

<div class="login-wrap">
  <form class="login-card" on:submit|preventDefault={submit}>
    <div class="login-head">
      <div class="brand-ring"><i></i></div>
      <div>
        <h1>uPanel for JIDU Routers</h1>
        <p>OpenWrt ubus / UCI Control Center</p>
      </div>
    </div>
    {#if error}
      <div class="banner crit">{error}</div>
    {/if}
    <div class="field" style="margin-bottom:12px">
      <label for="u-user">Router Username</label>
      <input id="u-user" type="text" bind:value={username} autocomplete="username" />
    </div>
    <div class="field" style="margin-bottom:16px">
      <label for="u-pass">Password</label>
      <input id="u-pass" type="password" bind:value={password} placeholder="Router root password" autocomplete="current-password" />
    </div>
    <button type="submit" class="btn primary" style="width:100%" disabled={loading}>
      {loading ? 'Signing in…' : isMockMode() ? 'Sign in to Live Demo' : 'Sign in via OpenWrt ubus'}
    </button>
    {#if isMockMode()}
      <div class="banner info" style="margin:12px 0 0;padding:8px 10px;font-size:12px">
        Demo mode: enter any username/password (or leave blank) to sign back in.
      </div>
    {/if}
    <p class="dim" style="margin:12px 0 0;font-size:12px;text-align:center">
      Runs safely alongside LuCI (<code>/cgi-bin/luci</code>) with anti-lockout rollback.
    </p>
  </form>
</div>

<style>
  .login-wrap {
    min-height: 100vh;
    display: grid;
    place-items: center;
    padding: 20px;
    background: var(--bg);
  }
  .login-card {
    width: min(400px, 100%);
    padding: 26px;
    border-radius: 14px;
    background: var(--panel);
    border: 1px solid var(--line);
    box-shadow: var(--shadow-lg);
  }
  .login-head {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 18px;
  }
  .login-head h1 { margin: 0; font-size: 18px; }
  .login-head p { margin: 2px 0 0; font-size: 12.5px; color: var(--muted); }
</style>
