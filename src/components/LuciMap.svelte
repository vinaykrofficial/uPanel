<script context="module" lang="ts">
  export interface LuciRow {
    setting: string;
    luci: string;
    uci: string;
    ubus?: string;
  }
</script>

<script lang="ts">
  export let rows: LuciRow[] = [];
</script>

<details class="adv" style="margin-top:18px">
  <summary>Where to verify in OpenWrt LuCI &amp; UCI ({rows.length} mappings)</summary>
  <div class="adv-body" style="padding:0">
    <div class="tbl-wrap">
      <table class="tbl">
        <thead>
          <tr>
            <th>Setting</th>
            <th>LuCI Path</th>
            <th>UCI Config / Section</th>
            <th>ubus / Backend</th>
          </tr>
        </thead>
        <tbody>
          {#each rows as r}
            <tr>
              <td><b>{r.setting}</b></td>
              <td><span class="tag accent">{r.luci}</span></td>
              <td class="mono muted">{r.uci}</td>
              <td class="mono dim">{r.ubus || 'uci set / apply'}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </div>
</details>
