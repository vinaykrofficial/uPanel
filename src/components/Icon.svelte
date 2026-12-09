<script lang="ts">
  export let name: string;
  export let size = 18;
</script>

<svg
  width={size}
  height={size}
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="1.8"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
>
  {#if name === 'home'}
    <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />
  {:else if name === 'topology'}
    <circle cx="12" cy="5" r="2.5" /><circle cx="5" cy="19" r="2.5" /><circle cx="19" cy="19" r="2.5" />
    <path d="M12 7.5v4.5M12 12l-5.5 4.8M12 12l5.5 4.8" />
  {:else if name === 'clients'}
    <rect x="2.5" y="4" width="13" height="10" rx="1.5" /><path d="M6 18h6M9 14v4" />
    <rect x="16" y="8" width="5.5" height="11" rx="1.2" /><path d="M18.5 16.5h.5" />
  {:else if name === 'wifi'}
    <path d="M5 12.55a11 11 0 0 1 14.08 0M1.42 9a16 16 0 0 1 21.16 0M8.53 16.11a6 6 0 0 1 6.95 0" />
    <circle cx="12" cy="19.5" r="1" fill="currentColor" />
  {:else if name === 'network'}
    <circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18" />
  {:else if name === 'shield'}
    <path d="M12 3 4.5 6.2v5.4c0 5 3.2 8.7 7.5 10.1 4.3-1.4 7.5-5.1 7.5-10.1V6.2z" />
    <path d="m9 12 2 2 4-4" />
  {:else if name === 'qos'}
    <path d="M3 17h3l3-10 4 14 3-8 2 4h3" />
  {:else if name === 'system'}
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
  {:else if name === 'router'}
    <rect x="2.5" y="13" width="19" height="7" rx="2" /><path d="M6.5 16.5h.01M10 16.5h.01M14.5 16.5h3.5M7 13V7M17 13V7M4.5 5.5a3.5 3.5 0 0 1 5 0M14.5 5.5a3.5 3.5 0 0 1 5 0" />
  {:else if name === 'cloud'}
    <path d="M17.5 19H7a4.5 4.5 0 0 1-.4-8.98A6 6 0 0 1 18.4 11a4 4 0 0 1-.9 8Z" />
  {:else if name === 'phone'}
    <rect x="7" y="2.5" width="10" height="19" rx="2.5" /><path d="M11 18.5h2" />
  {:else if name === 'laptop'}
    <rect x="4" y="5" width="16" height="10" rx="1.5" /><path d="M2 19h20" />
  {:else if name === 'pc'}
    <rect x="3" y="4" width="18" height="12" rx="1.5" /><path d="M8 20h8M12 16v4" />
  {:else if name === 'tv'}
    <rect x="2.5" y="4" width="19" height="13" rx="1.5" /><path d="M8 21h8" />
  {:else if name === 'tablet'}
    <rect x="4.5" y="2.5" width="15" height="19" rx="2" /><path d="M11 18.5h2" />
  {:else if name === 'game'}
    <rect x="2.5" y="8" width="19" height="9" rx="4" /><path d="M6.5 12.5h3M8 11v3M15.5 11.5h.01M17.5 13.5h.01" />
  {:else if name === 'iot'}
    <rect x="7" y="7" width="10" height="10" rx="2" /><path d="M10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4" />
  {:else if name === 'search'}
    <circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" />
  {:else if name === 'sun'}
    <circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
  {:else if name === 'moon'}
    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z" />
  {:else if name === 'eye'}
    <path d="M2 12s3.8-6.5 10-6.5S22 12 22 12s-3.8 6.5-10 6.5S2 12 2 12Z" /><circle cx="12" cy="12" r="2.8" />
  {:else if name === 'eye-off'}
    <path d="M3 3l18 18M10.6 10.6a2.8 2.8 0 0 0 3.8 3.8M9.9 5.2A10.7 10.7 0 0 1 22 12s-1.5 2.7-4.2 4.6M6.5 6.5C4 8.2 2 12 2 12s3.8 6.5 10 6.5c1.6 0 3.1-.4 4.4-1" />
  {:else if name === 'lock'}
    <rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" />
  {:else if name === 'menu'}
    <path d="M4 6h16M4 12h16M4 18h16" />
  {:else if name === 'x'}
    <path d="M18 6 6 18M6 6l12 12" />
  {:else if name === 'check'}
    <path d="m5 12 5 5L20 7" />
  {:else if name === 'warn'}
    <path d="M12 3 2.5 20h19L12 3Z" /><path d="M12 9.5v4.5M12 17h.01" />
  {:else if name === 'refresh'}
    <path d="M3 12a9 9 0 0 1 15.3-6.4L21 8M21 3v5h-5M21 12a9 9 0 0 1-15.3 6.4L3 16M3 21v-5h5" />
  {:else if name === 'logout'}
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
    <polyline points="16 17 21 12 16 7" />
    <line x1="21" y1="12" x2="9" y2="12" />
  {:else if name === 'user'}
    <circle cx="12" cy="8" r="4" />
    <path d="M4.5 20a7.5 7.5 0 0 1 15 0" />
  {:else if name === 'arrow-right'}
    <path d="M5 12h14M13 6l6 6-6 6" />
  {:else}
    <circle cx="12" cy="12" r="9" />
  {/if}
</svg>
