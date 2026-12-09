<script lang="ts">
  import { isMockMode, login } from '../lib/ubus';
  import { theme } from '../lib/stores';
  import { toast } from '../lib/toast';
  import Icon from './Icon.svelte';

  let username = 'root';
  let password = '';
  let showPassword = false;
  let rememberSession = true;
  let loading = false;
  let error = '';

  const demo = isMockMode();

  $: isDark =
    $theme === 'dark' ||
    ($theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  function toggleTheme() {
    theme.set(isDark ? 'light' : 'dark');
  }

  function fillDemo() {
    username = 'root';
    password = 'jidu-ax6000-demo';
    error = '';
  }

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

<div class="unifi-login">
  <!-- Ambient UniFi Mesh Backdrop -->
  <div class="unifi-bg" aria-hidden="true">
    <div class="bg-grid"></div>
    <div class="bg-orb orb-top"></div>
    <div class="bg-orb orb-bottom"></div>
    <div class="bg-rings">
      <span></span><span></span><span></span>
    </div>
  </div>

  <!-- Minimal UniFi OS Top Utility Strip -->
  <header class="unifi-bar">
    <div class="console-pill">
      <span class="led-dot" class:demo></span>
      <span class="console-name">JIDU AX6000</span>
      <span class="sep">·</span>
      <span class="mono console-addr">{demo ? 'Demo Sandbox' : '192.168.2.1'}</span>
    </div>

    <div class="bar-actions">
      <a class="bar-link" href="/cgi-bin/luci" title="Open classic OpenWrt LuCI interface">
        <span>Classic LuCI</span>
      </a>
      <button
        type="button"
        class="bar-btn"
        on:click={toggleTheme}
        title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
        aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      >
        <Icon name={isDark ? 'sun' : 'moon'} size={15} />
        <span>{isDark ? 'Light' : 'Dark'}</span>
      </button>
    </div>
  </header>

  <!-- Centered UniFi OS Glass Sign-In Stage -->
  <main class="unifi-stage">
    <form class="unifi-card" on:submit|preventDefault={submit}>
      <div class="card-glow" aria-hidden="true"></div>

      <div class="card-hero">
        <div class="unifi-emblem" aria-hidden="true">
          <div class="emblem-halo"></div>
          <div class="emblem-core">
            <span class="emblem-led"></span>
          </div>
        </div>

        <div class="hero-copy">
          {#if demo}
            <div class="mode-badge">
              <span class="mode-pulse"></span>
              <span>Interactive Live Demo</span>
            </div>
          {:else}
            <div class="mode-badge prod">
              <span>Local Router Console</span>
            </div>
          {/if}
          <h1>Sign in to uPanel</h1>
          <p>JIDU OpenWrt Control Center &amp; Telemetry</p>
        </div>
      </div>

      {#if error}
        <div class="banner crit login-err" role="alert">
          <Icon name="warn" size={16} />
          <span>{error}</span>
        </div>
      {/if}

      <div class="form-stack">
        <div class="u-field">
          <div class="u-label-row">
            <label for="u-user">Username</label>
            <span class="u-hint mono">OpenWrt root</span>
          </div>
          <div class="u-input-wrap">
            <span class="u-lead"><Icon name="user" size={16} /></span>
            <input
              id="u-user"
              type="text"
              bind:value={username}
              placeholder="root"
              autocomplete="username"
              spellcheck="false"
            />
          </div>
        </div>

        <div class="u-field">
          <div class="u-label-row">
            <label for="u-pass">Password</label>
            {#if demo}
              <button type="button" class="u-text-btn" on:click={fillDemo}>
                Fill demo key
              </button>
            {/if}
          </div>
          <div class="u-input-wrap">
            <span class="u-lead"><Icon name="lock" size={16} /></span>
            <input
              id="u-pass"
              type={showPassword ? 'text' : 'password'}
              value={password}
              on:input={(e) => (password = e.currentTarget.value)}
              placeholder={demo ? 'Optional in demo mode' : 'Enter router root password'}
              autocomplete="current-password"
            />
            <button
              type="button"
              class="u-trail-btn"
              on:click={() => (showPassword = !showPassword)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              title={showPassword ? 'Hide password' : 'Show password'}
            >
              <Icon name={showPassword ? 'eye-off' : 'eye'} size={16} />
            </button>
          </div>
        </div>

        <div class="u-options">
          <label class="u-check">
            <input type="checkbox" bind:checked={rememberSession} />
            <span>Keep console session</span>
          </label>
          <span class="u-rpc-badge">
            <Icon name="shield" size={13} />
            <span>{demo ? 'Simulated ubus' : 'Direct ubus RPC'}</span>
          </span>
        </div>
      </div>

      <button type="submit" class="u-submit" disabled={loading}>
        {#if loading}
          <span class="u-spinner" aria-hidden="true"></span>
          <span>Authenticating…</span>
        {:else}
          <span>{demo ? 'Sign in to Live Demo' : 'Sign In'}</span>
          <Icon name="arrow-right" size={16} />
        {/if}
      </button>

      {#if demo}
        <div class="demo-note">
          <span class="demo-dot" aria-hidden="true"></span>
          <span>Demo sandbox active — sign in with any credentials or leave password blank.</span>
        </div>
      {/if}

      <div class="card-footer">
        <div class="foot-chip">
          <b>ubus / UCI</b>
          <span>Zero-daemon native</span>
        </div>
        <div class="foot-chip">
          <b>Anti-Lockout</b>
          <span>60s auto-rollback</span>
        </div>
        <div class="foot-chip">
          <b>LuCI Parity</b>
          <span>Full feature stack</span>
        </div>
      </div>
    </form>

    <p class="legal-note">
      uPanel for JIDU Routers · Safe dual-stack alongside <code>/cgi-bin/luci</code>
    </p>
  </main>
</div>

<style>
  .unifi-login {
    position: relative;
    min-height: 100vh;
    min-height: 100dvh;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    background: var(--bg);
    color: var(--ink);
  }

  /* Atmospheric UniFi OS Mesh Backdrop */
  .unifi-bg {
    position: fixed;
    inset: 0;
    pointer-events: none;
    overflow: hidden;
    z-index: 0;
  }

  .bg-grid {
    position: absolute;
    inset: 0;
    background-image: radial-gradient(color-mix(in srgb, var(--ink) 12%, transparent) 1px, transparent 1px);
    background-size: 28px 28px;
    mask-image: radial-gradient(ellipse 75% 70% at 50% 45%, #000 35%, transparent 100%);
    -webkit-mask-image: radial-gradient(ellipse 75% 70% at 50% 45%, #000 35%, transparent 100%);
    opacity: 0.45;
  }

  .bg-orb {
    position: absolute;
    border-radius: 50%;
    filter: blur(78px);
    opacity: 0.55;
  }

  .orb-top {
    width: 620px;
    height: 460px;
    top: -170px;
    left: 50%;
    transform: translateX(-50%);
    background: radial-gradient(circle, rgba(0, 111, 255, 0.28), rgba(56, 189, 248, 0.1) 55%, transparent 72%);
  }

  .orb-bottom {
    width: 520px;
    height: 360px;
    bottom: -160px;
    right: -80px;
    background: radial-gradient(circle, rgba(14, 165, 233, 0.16), transparent 70%);
  }

  :root[data-theme="dark"] .orb-top {
    background: radial-gradient(circle, rgba(76, 143, 247, 0.26), rgba(14, 165, 233, 0.09) 55%, transparent 72%);
  }

  .bg-rings {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -52%);
    width: 780px;
    height: 780px;
    display: grid;
    place-items: center;
    opacity: 0.28;
  }

  .bg-rings span {
    position: absolute;
    border-radius: 50%;
    border: 1px solid color-mix(in srgb, var(--accent) 26%, transparent);
    mask-image: radial-gradient(circle, transparent 20%, #000 60%, transparent 96%);
  }
  .bg-rings span:nth-child(1) { width: 420px; height: 420px; }
  .bg-rings span:nth-child(2) { width: 600px; height: 600px; opacity: 0.65; }
  .bg-rings span:nth-child(3) { width: 780px; height: 780px; opacity: 0.35; }

  /* Top Utility Chrome */
  .unifi-bar {
    position: relative;
    z-index: 2;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 16px 24px;
    flex-wrap: wrap;
  }

  .console-pill {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 6px 12px;
    border-radius: 999px;
    background: color-mix(in srgb, var(--panel) 82%, transparent);
    border: 1px solid var(--line);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    font-size: 12.5px;
    box-shadow: var(--shadow-sm);
  }

  .led-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--good);
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--good) 22%, transparent);
  }
  .led-dot.demo {
    background: var(--accent);
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 24%, transparent);
  }

  .console-name { font-weight: 700; letter-spacing: -0.1px; }
  .sep { color: var(--faint); }
  .console-addr { color: var(--muted); font-size: 11.5px; }

  .bar-actions {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .bar-link, .bar-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 32px;
    padding: 0 12px;
    border-radius: 999px;
    border: 1px solid var(--line);
    background: color-mix(in srgb, var(--panel) 82%, transparent);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    color: var(--ink-dim);
    font-size: 12.5px;
    font-weight: 600;
    text-decoration: none;
    cursor: pointer;
    transition: border-color 0.15s, color 0.15s, background 0.15s;
  }

  .bar-link:hover, .bar-btn:hover {
    border-color: var(--accent);
    color: var(--hover-ink);
    background: var(--hover-bg);
  }

  /* Stage & UniFi Card */
  .unifi-stage {
    position: relative;
    z-index: 2;
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 12px 18px 34px;
    gap: 16px;
  }

  .unifi-card {
    position: relative;
    width: min(432px, 100%);
    padding: 32px 30px 26px;
    border-radius: 22px;
    background: color-mix(in srgb, var(--panel) 88%, transparent);
    border: 1px solid color-mix(in srgb, var(--line-strong) 75%, var(--accent) 14%);
    box-shadow:
      var(--shadow-lg),
      inset 0 1px 0 color-mix(in srgb, #fff 28%, transparent);
    backdrop-filter: blur(24px) saturate(160%);
    -webkit-backdrop-filter: blur(24px) saturate(160%);
    animation: card-enter 0.32s cubic-bezier(0.22, 1, 0.36, 1);
    overflow: hidden;
  }

  :root[data-theme="dark"] .unifi-card {
    background: color-mix(in srgb, var(--panel) 84%, #0a0d12);
    box-shadow:
      0 28px 70px -14px rgba(0, 0, 0, 0.78),
      0 0 0 1px rgba(255, 255, 255, 0.04),
      inset 0 1px 0 rgba(255, 255, 255, 0.06);
  }

  @keyframes card-enter {
    from { opacity: 0; transform: translateY(10px) scale(0.985); }
    to { opacity: 1; transform: none; }
  }

  .card-glow {
    position: absolute;
    top: -1px;
    left: 20%;
    right: 20%;
    height: 2px;
    background: linear-gradient(90deg, transparent, var(--accent), #38bdf8, transparent);
    opacity: 0.9;
  }

  .card-hero {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    margin-bottom: 24px;
  }

  /* Iconic UniFi Glowing AP Ring Emblem */
  .unifi-emblem {
    position: relative;
    width: 68px;
    height: 68px;
    display: grid;
    place-items: center;
    margin-bottom: 14px;
  }

  .emblem-halo {
    position: absolute;
    inset: -6px;
    border-radius: 22px;
    background: radial-gradient(circle, color-mix(in srgb, var(--accent) 34%, transparent), transparent 68%);
    animation: halo-pulse 3.6s ease-in-out infinite;
  }

  @keyframes halo-pulse {
    0%, 100% { transform: scale(0.95); opacity: 0.65; }
    50% { transform: scale(1.06); opacity: 1; }
  }

  .emblem-core {
    position: relative;
    width: 60px;
    height: 60px;
    border-radius: 18px;
    background: linear-gradient(155deg, #2563eb 0%, #0054c7 48%, #0f172a 100%);
    display: grid;
    place-items: center;
    box-shadow:
      0 12px 26px -6px color-mix(in srgb, var(--accent) 55%, transparent),
      inset 0 1px 1px rgba(255, 255, 255, 0.35);
    border: 1px solid rgba(255, 255, 255, 0.16);
  }

  .emblem-led {
    width: 28px;
    height: 28px;
    border-radius: 50%;
    border: 4px solid #ffffff;
    box-shadow:
      0 0 16px rgba(96, 165, 250, 0.9),
      inset 0 0 8px rgba(96, 165, 250, 0.55);
  }

  .mode-badge {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 3px 10px;
    border-radius: 999px;
    background: var(--accent-soft);
    border: 1px solid color-mix(in srgb, var(--accent) 30%, transparent);
    color: var(--accent-deep);
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.6px;
    text-transform: uppercase;
    margin-bottom: 10px;
  }
  :root[data-theme="dark"] .mode-badge { color: #8cb7ff; }
  .mode-badge.prod {
    background: var(--panel-2);
    border-color: var(--line);
    color: var(--muted);
  }

  .mode-pulse {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--accent);
    box-shadow: 0 0 8px var(--accent);
  }

  .hero-copy h1 {
    margin: 0;
    font-size: 22px;
    font-weight: 700;
    letter-spacing: -0.45px;
    line-height: 1.2;
  }

  .hero-copy p {
    margin: 5px 0 0;
    font-size: 13px;
    color: var(--muted);
  }

  .login-err {
    margin-bottom: 16px;
    padding: 10px 12px;
    font-size: 12.5px;
  }

  /* Input Stack */
  .form-stack {
    display: flex;
    flex-direction: column;
    gap: 15px;
    margin-bottom: 20px;
  }

  .u-field {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .u-label-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .u-label-row label {
    font-size: 12.5px;
    font-weight: 600;
    color: var(--ink-dim);
  }

  .u-hint {
    font-size: 11px;
    color: var(--faint);
  }

  .u-text-btn {
    border: 0;
    background: transparent;
    padding: 0;
    font-size: 11.5px;
    font-weight: 600;
    color: var(--accent);
    cursor: pointer;
  }
  .u-text-btn:hover { text-decoration: underline; }

  .u-input-wrap {
    position: relative;
    display: flex;
    align-items: center;
  }

  .u-lead {
    position: absolute;
    left: 12px;
    display: inline-flex;
    color: var(--faint);
    pointer-events: none;
    transition: color 0.15s;
  }

  .u-input-wrap input {
    width: 100%;
    height: 42px;
    padding: 0 40px 0 38px;
    border-radius: 12px;
    border: 1px solid var(--line-strong);
    background: color-mix(in srgb, var(--bg) 78%, var(--panel));
    color: var(--ink);
    font-size: 14px;
    transition: border-color 0.15s, box-shadow 0.15s, background 0.15s;
  }

  :root[data-theme="dark"] .u-input-wrap input {
    background: rgba(11, 13, 18, 0.78);
    border-color: var(--line-strong);
  }

  .u-input-wrap input:focus {
    outline: none;
    border-color: var(--accent);
    background: var(--panel);
    box-shadow: 0 0 0 3.5px color-mix(in srgb, var(--accent) 20%, transparent);
  }

  .u-input-wrap:focus-within .u-lead {
    color: var(--accent);
  }

  .u-trail-btn {
    position: absolute;
    right: 6px;
    width: 30px;
    height: 30px;
    border-radius: 8px;
    border: 0;
    background: transparent;
    color: var(--muted);
    display: grid;
    place-items: center;
    cursor: pointer;
    transition: background 0.12s, color 0.12s;
  }
  .u-trail-btn:hover {
    background: var(--hover-bg);
    color: var(--hover-ink);
  }

  .u-options {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding-top: 2px;
    font-size: 12.5px;
  }

  .u-check {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    color: var(--ink-dim);
    cursor: pointer;
    user-select: none;
  }
  .u-check input {
    width: 15px;
    height: 15px;
    accent-color: var(--accent);
    cursor: pointer;
  }

  .u-rpc-badge {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-size: 11.5px;
    color: var(--muted);
    font-weight: 500;
  }

  /* Primary UniFi CTA Button */
  .u-submit {
    width: 100%;
    height: 44px;
    border: 0;
    border-radius: 12px;
    background: linear-gradient(135deg, var(--accent-deep) 0%, var(--accent) 60%, #3b82f6 100%);
    color: #fff;
    font-size: 14px;
    font-weight: 600;
    letter-spacing: -0.1px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    cursor: pointer;
    box-shadow:
      0 10px 24px -8px color-mix(in srgb, var(--accent) 65%, transparent),
      inset 0 1px 0 rgba(255, 255, 255, 0.28);
    transition: transform 0.12s ease-out, box-shadow 0.18s, filter 0.15s;
  }

  .u-submit:hover:not(:disabled) {
    filter: brightness(1.06);
    transform: translateY(-1px);
    box-shadow:
      0 14px 30px -8px color-mix(in srgb, var(--accent) 75%, transparent),
      inset 0 1px 0 rgba(255, 255, 255, 0.35);
  }

  .u-submit:active:not(:disabled) {
    transform: scale(0.985);
  }

  .u-submit:disabled {
    opacity: 0.65;
    cursor: wait;
  }

  .u-spinner {
    width: 15px;
    height: 15px;
    border-radius: 50%;
    border: 2px solid rgba(255, 255, 255, 0.35);
    border-top-color: #fff;
    animation: spin 0.7s linear infinite;
  }
  @keyframes spin { to { transform: rotate(360deg); } }

  .demo-note {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 14px;
    padding: 9px 12px;
    border-radius: 10px;
    background: color-mix(in srgb, var(--accent-soft) 72%, transparent);
    border: 1px solid color-mix(in srgb, var(--accent) 24%, transparent);
    font-size: 12px;
    color: var(--ink-dim);
    line-height: 1.35;
  }

  .demo-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--accent);
    flex: none;
  }

  /* Capability Footer Strip */
  .card-footer {
    margin-top: 22px;
    padding-top: 16px;
    border-top: 1px solid var(--line-soft);
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
    text-align: center;
  }

  .foot-chip {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 6px 4px;
    border-radius: 9px;
    background: color-mix(in srgb, var(--panel-2) 62%, transparent);
  }

  .foot-chip b {
    font-size: 11.5px;
    font-weight: 700;
    color: var(--ink);
  }

  .foot-chip span {
    font-size: 10.5px;
    color: var(--muted);
  }

  .legal-note {
    margin: 0;
    font-size: 12px;
    color: var(--faint);
    text-align: center;
  }

  .legal-note code {
    font-family: var(--font-mono);
    font-size: 11px;
    padding: 1px 5px;
    border-radius: 5px;
    background: var(--panel);
    border: 1px solid var(--line);
    color: var(--muted);
  }

  @media (max-width: 480px) {
    .unifi-bar { padding: 12px 14px; }
    .unifi-card { padding: 26px 20px 22px; border-radius: 18px; }
    .card-footer { grid-template-columns: 1fr; }
  }
</style>
