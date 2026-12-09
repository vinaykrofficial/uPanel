<script lang="ts">
  import Shell from './components/Shell.svelte';
  import Login from './components/Login.svelte';
  import { session } from './lib/stores';
  import { restoreSession } from './lib/ubus';

  const booting = restoreSession().then((username) => {
    if (username) session.set({ username });
  });
</script>

{#await booting}
  <div style="position:fixed;inset:0;background:var(--bg)"></div>
{:then}
  {#if $session.username}
    <Shell />
  {:else}
    <Login />
  {/if}
{/await}
