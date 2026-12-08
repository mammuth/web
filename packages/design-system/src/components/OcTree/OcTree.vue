<template>
  <oc-list
    ref="tree"
    v-bind="$attrs"
    role="tree"
    class="oc-tree"
    @keydown="onKeydown"
    @focusin="onFocusin"
    @focusout="onFocusout"
  >
    <slot />
  </oc-list>
</template>

<script setup lang="ts">
import { type ComponentPublicInstance, unref, useTemplateRef } from 'vue'
import OcList from '../OcList/OcList.vue'
import { useTreeKeyboard } from './useTreeKeyboard'

export interface Slots {
  /**
   * @docs The items of the first level of the tree, `oc-tree-item` components.
   */
  default?: () => unknown
}

defineOptions({ inheritAttrs: false })
defineSlots<Slots>()

const tree = useTemplateRef<ComponentPublicInstance>('tree')
const { onKeydown, onFocusin, onFocusout } = useTreeKeyboard({ tree: () => unref(tree)?.$el })
</script>
