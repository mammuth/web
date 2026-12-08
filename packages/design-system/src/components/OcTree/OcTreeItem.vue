<template>
  <li class="oc-tree-item" role="none">
    <div
      ref="row"
      v-oc-tooltip="tooltip"
      v-bind="$attrs"
      class="oc-tree-item-row flex min-h-[32px] items-center gap-0.5 rounded-sm mb-0.5 pe-2"
      :class="rowClass"
      :style="{ paddingInlineStart: indent }"
    >
      <oc-button
        appearance="raw"
        no-hover
        tabindex="-1"
        aria-hidden="true"
        class="oc-tree-item-toggle size-6 shrink-0 rounded-md text-role-on-surface-variant"
        @mousedown.prevent
        @click="toggle"
      >
        <oc-spinner v-if="isLoading" size="xsmall" />
        <oc-icon
          v-else
          name="arrow-right-s"
          fill-type="line"
          size-class="size-4"
          class="motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-in-out"
          :class="isExpanded ? 'rotate-90' : 'rtl:-scale-x-100'"
        />
      </oc-button>
      <router-link
        ref="item"
        :to="to"
        role="treeitem"
        draggable="false"
        class="oc-tree-item-link flex min-w-0 grow items-center gap-2.5 py-1 text-base text-inherit"
        :aria-level="level + 1"
        :aria-setsize="setsize"
        :aria-posinset="posinset"
        :aria-expanded="isExpandable ? isExpanded : undefined"
        :aria-current="isCurrent ? 'location' : undefined"
        :aria-owns="isExpanded && $slots.children ? groupId : undefined"
      >
        <slot />
      </router-link>
    </div>
    <oc-list
      v-if="isExpanded && $slots.children"
      :id="groupId"
      role="group"
      class="oc-tree-item-children"
    >
      <slot name="children" />
    </oc-list>
  </li>
</template>

<script setup lang="ts">
import {
  type ComponentPublicInstance,
  computed,
  onBeforeUnmount,
  onMounted,
  unref,
  useId,
  useTemplateRef,
  watch
} from 'vue'
import type { RouteLocationRaw } from 'vue-router'
import OcButton from '../OcButton/OcButton.vue'
import OcIcon from '../OcIcon/OcIcon.vue'
import OcList from '../OcList/OcList.vue'
import OcSpinner from '../OcSpinner/OcSpinner.vue'
import { getTreeIndent } from '../../helpers'
import { useTreeContext } from './useTreeKeyboard'

export interface Props {
  /**
   * @docs The level of the item in the tree, starting at 0.
   */
  level: number
  /**
   * @docs The position of the item among the items of its parent, starting at 1.
   * @default 1
   */
  posinset?: number
  /**
   * @docs The number of items of the parent of the item.
   * @default 1
   */
  setsize?: number
  /**
   * @docs The route the item links to.
   */
  to: RouteLocationRaw
  /**
   * @docs Determines if the children of the item are shown.
   * @default false
   */
  isExpanded?: boolean
  /**
   * @docs Determines if the item can have children. Items known to have none are end nodes of the tree.
   * @default true
   */
  isExpandable?: boolean
  /**
   * @docs Determines if the children of the item are being loaded.
   * @default false
   */
  isLoading?: boolean
  /**
   * @docs Determines if the item links to the current location.
   * @default false
   */
  isCurrent?: boolean
  /**
   * @docs Determines if the item is highlighted, e.g. as the target of a drop.
   * @default false
   */
  isHighlighted?: boolean
  /**
   * @docs The tooltip of the row of the item.
   */
  tooltip?: string
}

export interface Emits {
  /**
   * @docs Emitted when the item is supposed to show its children.
   */
  (e: 'expand'): void
  /**
   * @docs Emitted when the item is supposed to hide its children.
   */
  (e: 'collapse'): void
}

export interface Slots {
  /**
   * @docs Content of the item, e.g. an icon and a name.
   */
  default?: () => unknown
  /**
   * @docs The items below the item, `oc-tree-item` components. Leave the slot out for items without children.
   */
  children?: () => unknown
}

// attributes and listeners apply to the row, e.g. to make it a drag source or a drop target
defineOptions({ inheritAttrs: false })

const {
  level,
  posinset = 1,
  setsize = 1,
  to,
  isExpanded = false,
  isExpandable = true,
  isLoading = false,
  isCurrent = false,
  isHighlighted = false,
  tooltip = undefined
} = defineProps<Props>()

const emit = defineEmits<Emits>()
defineSlots<Slots>()

const groupId = useId()
const indent = computed(() => getTreeIndent(level))

function toggle() {
  if (isExpanded) {
    emit('collapse')
    return
  }
  emit('expand')
}

// only the current location stands out. secondary-container is left for highlighted items.
const rowClass = computed(() => {
  if (isHighlighted) {
    return 'oc-tree-item-highlighted !bg-role-secondary-container text-role-on-secondary-container'
  }
  if (isCurrent) {
    return 'active bg-role-surface text-role-on-surface outline outline-role-surface-container-highest'
  }
  return 'text-role-on-surface-variant hover:bg-role-surface-container-highest'
})

// the tree handles the keyboard, the chevron is for the mouse only
const tree = useTreeContext()
const row = useTemplateRef<HTMLElement>('row')
const item = useTemplateRef<ComponentPublicInstance>('item')
let itemElement: HTMLElement | null = null

onMounted(() => {
  itemElement = unref(item)?.$el
  tree?.register(itemElement, {
    isParent: () => isExpandable,
    isExpanded: () => isExpanded,
    expand: () => emit('expand'),
    collapse: () => emit('collapse')
  })
})
onBeforeUnmount(() => {
  tree?.unregister(itemElement)
})
watch(
  () => isCurrent,
  () => tree?.updateTabStop()
)

defineExpose({ row })
</script>
