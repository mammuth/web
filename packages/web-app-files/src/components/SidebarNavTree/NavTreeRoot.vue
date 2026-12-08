<template>
  <!-- the keys of the files view (e.g. the arrows for the selection) don't apply in the tree -->
  <oc-tree v-bind="$attrs" class="oc-nav-tree" data-custom-key-bindings-disabled="true">
    <slot />
  </oc-tree>
  <oc-hidden-announcer class="oc-nav-tree-announcer" :announcement="announcement" />
</template>

<script setup lang="ts">
import { provideNavTreeDrop } from '../../composables/sidebarNavTree'

defineOptions({ inheritAttrs: false })

const { announcement } = provideNavTreeDrop()
</script>
