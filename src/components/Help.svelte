<script lang="ts">
  export let text: string;
</script>

<button
  type="button"
  class="help-btn"
  title={text}
  aria-label={text}
  on:click|stopPropagation={() => {}}
>?</button>
