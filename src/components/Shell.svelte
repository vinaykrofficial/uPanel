<script lang="ts">
  import { onMount, onDestroy, tick } from 'svelte';
  import {
    route, routeTab, go, theme, redact, routerReachable,
    httpWarnDismissed, commandPaletteOpen, type ThemeMode
  } from '../lib/stores';
  import { NAV_GROUPS, CATEGORIES } from '../lib/nav';
  import { isMockMode, logout } from '../lib/ubus';
  import { startTelemetryTicker, wanMeta } from '../lib/telemetry';
  import { formatMbps } from '../lib/validate';
  import { stagedList } from '../lib/unsaved';
  import { attachSegGliders, syncNavGlider } from '../lib/uiMotion';
  import Icon from './Icon.svelte';
  import CommandPalette from './CommandPalette.svelte';
  import ChangesBar from './ChangesBar.svelte';
  import ConfirmApply from './ConfirmApply.svelte';
  import DeviceDrawer from './DeviceDrawer.svelte';
  import Toasts from './Toasts.svelte';

  let sidebarOpen = false;
  let ticker: ReturnType<typeof setInterval> | undefined;
  let mainEl: HTMLElement | undefined;
  let sidebarEl: HTMLElement | undefined;
  let navGliderEl: HTMLElement | undefined;
  let detachGliders: (() => void) | undefined;
  let navReady = false;

  const isPlainHttp =
    typeof location !== 'undefined' &&
    location.protocol === 'http:' &&
    location.hostname !== 'localhost' &&
    location.hostname !== '127.0.0.1';

  const loaders: Record<string, () => Promise<{ default: any }>> = {
    dashboard: () => import('../screens/DashboardHub.svelte'),
    topology: () => import('../screens/TopologyHub.svelte'),
    clients: () => import('../screens/ClientsHub.svelte'),
    wifi: () => import('../screens/WifiHub.svelte'),
    network: () => import('../screens/NetworkHub.svelte'),
    security: () => import('../screens/SecurityHub.svelte'),
    traffic: () => import('../screens/TrafficHub.svelte'),
    system: () => import('../screens/SystemHub.svelte')
  };

  $: cat = CATEGORIES[$route] ?? CATEGORIES.dashboard;
  $: activeTabObj = cat.tabs.find((t) => t.id === $routeTab) ?? cat.tabs[0];
  $: activeLoader = loaders[cat.id] ?? loaders.dashboard;

  $: if (navReady && cat.id) {
    tick().then(() => syncNavGlider(sidebarEl, navGliderEl));
  }

  function cycleTheme() {
    const order: ThemeMode[] = ['light', 'dark', 'system'];
    const idx = order.indexOf($theme);
    theme.set(order[(idx + 1) % order.length]);
  }

  onMount(async () => {
    ticker = startTelemetryTicker();
    await tick();
    if (mainEl) detachGliders = attachSegGliders(mainEl);
    syncNavGlider(sidebarEl, navGliderEl, true);
    sidebarEl?.classList.add('has-glider');
    navReady = true;
  });
  onDestroy(() => {
    if (ticker) clearInterval(ticker);
    detachGliders?.();
  });
</script>

<div class="app">
  <div class="brandbar">
    <div class="brand-ring"><i></i></div>
    <div class="brand-txt">
      <b>uPanel</b>
      <span>JIDU · OpenWrt</span>
    </div>
  </div>

  <header class="topbar">
    <button
      type="button"
      class="hamburger"
      aria-label="Toggle navigation"
      on:click={() => (sidebarOpen = !sidebarOpen)}
    >
      <Icon name="menu" size={18} />
    </button>

    <div class="site-badge">
      <span class="led-wrap"><span class="led" class:down={!$routerReachable}></span></span>
      <div class="site-info">
        <b>Jidu AX6000 · Model 6411</b>
        <small class="sen">IPQ9554 · OpenWrt 25.12.6 · 192.168.2.1</small>
      </div>
    </div>

    <div class="top-spacer"></div>

    <span class="pill" class:up={$wanMeta.up} class:down={!$wanMeta.up} title="Live WAN Throughput & Latency (1s kernel counter sampling)">
      {$wanMeta.label}{#if $wanMeta.latMs != null} · {$wanMeta.latMs} ms{/if} · ↓ {formatMbps($wanMeta.rxBps)} · ↑ {formatMbps($wanMeta.txBps)}
    </span>

    {#if isMockMode()}
      <span class="tag purple">Interactive Demo</span>
    {/if}

    <button
      type="button"
      class="tbtn"
      on:click={() => commandPaletteOpen.set(true)}
      title="Quick Jump to any LuCI tab or setting"
    >
      <Icon name="search" size={14} />
      <span>Jump</span>
      <span class="kbd">Ctrl K</span>
    </button>

    <button
      type="button"
      class="tbtn icon"
      class:active={$redact}
      title="Privacy Redact Mode (blur IPs, MACs, domains)"
      aria-pressed={$redact}
      on:click={() => redact.update((v) => !v)}
    >
      <Icon name={$redact ? 'eye-off' : 'eye'} size={15} />
    </button>

    <button
      type="button"
      class="tbtn"
      title="Cycle Light / Dark / System theme"
      on:click={cycleTheme}
    >
      <Icon name={$theme === 'dark' ? 'moon' : 'sun'} size={15} />
      <span style="text-transform:capitalize">{$theme}</span>
    </button>

    <button
      type="button"
      class="tbtn"
      title="Sign out of uPanel"
      on:click={logout}
    >
      <Icon name="logout" size={15} />
      <span>Logout</span>
    </button>
  </header>

  <aside bind:this={sidebarEl} class="sidebar" class:open={sidebarOpen}>
    <span bind:this={navGliderEl} class="nav-glider" aria-hidden="true"></span>
    {#each NAV_GROUPS as group}
      <div class="nav-section">
        <div class="nav-label">{group.label}</div>
        {#each group.items as item}
          <button
            type="button"
            class="nav-item"
            class:active={cat.id === item.id}
            on:click={() => {
              go(item.id, item.defaultTab || '');
              sidebarOpen = false;
            }}
          >
            <Icon name={item.icon} size={17} />
            <span>{item.label}</span>
            {#if item.id === 'system' && $stagedList.length > 0}
              <span class="badge">{$stagedList.length}</span>
            {/if}
          </button>
        {/each}
      </div>
    {/each}

    <div class="nav-foot">
      <div><b>uPanel v1.0.2</b> · JIDU Edition</div>
      <div>Flux ubus safety · Lookout telemetry</div>
      <div>Full OpenWrt LuCI parity</div>
    </div>
  </aside>

  <main bind:this={mainEl} class="main">
    {#if !$routerReachable}
      <div class="banner crit" role="alert">
        <Icon name="warn" size={17} />
        <span><b>Router unreachable.</b> Retrying OpenWrt <code>/ubus</code> automatically…</span>
      </div>
    {/if}

    {#if isPlainHttp && !$httpWarnDismissed}
      <div class="banner warn" role="status">
        <Icon name="lock" size={17} />
        <span>
          Connected over unencrypted HTTP.
          <button type="button" class="btn ghost sm" on:click={() => go('system', 'admin')}>Enable HTTPS ›</button>
        </span>
        <button type="button" class="btn ghost sm" style="margin-left:auto" on:click={() => httpWarnDismissed.set(true)}>Dismiss</button>
      </div>
    {/if}

    <div class="hub-header">
      <div>
        <div class="breadcrumb">{cat.title} · {activeTabObj?.label}</div>
        <h1>{cat.title}</h1>
        <p>{cat.subtitle}</p>
      </div>
      <div style="display:flex;gap:8px;align-items:center">
        <button type="button" class="btn sm" on:click={() => go('system', 'wizard')}>Setup Wizard</button>
        <button type="button" class="btn sm" on:click={() => go('system', 'diag')}>Diagnostics</button>
      </div>
    </div>

    <div class="hub-tabs-scroll">
      <div class="hub-tabs-pill" role="tablist" aria-label="{cat.title} tabs">
        {#each cat.tabs as t}
          <button
            type="button"
            role="tab"
            aria-selected={$routeTab === t.id}
            class="hub-tab"
            class:active={$routeTab === t.id}
            on:click={() => go(cat.id, t.id)}
          >
            {t.label}
          </button>
        {/each}
      </div>
    </div>

    {#key `${cat.id}:${$routeTab}`}
      <div class="page-enter">
        {#await activeLoader()}
          <div class="panel"><div class="panel-b muted">Loading {cat.title}…</div></div>
        {:then mod}
          <svelte:component this={mod.default} tab={$routeTab} />
        {/await}
      </div>
    {/key}
  </main>
</div>

<CommandPalette />
<ChangesBar />
<ConfirmApply />
<DeviceDrawer />
<Toasts />
