<template>
  <oc-tree-item
    ref="treeItem"
    :to="target"
    :level="level"
    :posinset="posinset"
    :setsize="setsize"
    :is-expanded="isExpanded"
    :is-expandable="!hasNoSubfolders"
    :is-loading="isLoadingFirstTime"
    :is-current="isActive"
    :is-highlighted="isDropTargetActive"
    :tooltip="dropHint"
    :class="{ 'drop-target': isDropTargetActive }"
    :draggable="isDraggable"
    @dragstart="onDragStart"
    @expand="expand"
    @collapse="collapse"
    v-on="rowListeners"
  >
    <resource-icon :resource="resource" size-class="size-5" class="shrink-0" />
    <span class="truncate" :title="resource.name" v-text="resource.name" />
    <Teleport v-if="dragItem" to="body">
      <resource-ghost-element ref="ghostElement" :preview-items="[dragItem]" />
    </Teleport>
    <template v-if="hasVisibleChildren" #children>
      <nav-tree-node
        v-for="(folder, index) in folders"
        :key="folder.path"
        :space="space"
        :resource="folder"
        :level="level + 1"
        :posinset="index + 1"
        :setsize="folders.length"
      />
    </template>
  </oc-tree-item>
</template>

<script setup lang="ts">
import { computed, unref, useTemplateRef, watch } from 'vue'
import { OcTreeItem } from '@opencloud-eu/design-system/components'
import { isSpaceResource, Resource, SpaceResource } from '@opencloud-eu/web-client'
import {
  createFileRouteOptions,
  createLocationSpaces,
  ResourceGhostElement,
  ResourceIcon,
  useDragOverExpand,
  useDragDropTarget,
  useResourceDragSource
} from '@opencloud-eu/web-pkg'
import { useSidebarNavTreeStore } from '../../composables/piniaStores'
import {
  useNavTreeDropContext,
  useNavTreeExpand,
  useNavTreeLocation
} from '../../composables/sidebarNavTree'
import { getNavTreeNodeKey } from '../../helpers/sidebarNavTree'
import { navTreeDragDataType } from '../../helpers/sidebarNavTreeDrop'

const {
  space,
  resource,
  level,
  posinset = 1,
  setsize = 1
} = defineProps<{
  space: SpaceResource
  /** the folder of the node, or the space itself for the root of a space */
  resource: Resource
  level: number
  posinset?: number
  setsize?: number
}>()

const navTreeStore = useSidebarNavTreeStore()
const { isCurrentLocation } = useNavTreeLocation()
const { expandFolder } = useNavTreeExpand()

const key = computed(() => getNavTreeNodeKey(space.id, resource.path))
const folders = computed(() => navTreeStore.getFolders(unref(key)) || [])
const isExpanded = computed(() => navTreeStore.isExpanded(unref(key)))
const isActive = computed(() => isCurrentLocation(space, resource.path))
// the chevron stays for these as well, they just aren't parents in the tree
const hasNoSubfolders = computed(() => {
  return navTreeStore.areFoldersKnown(unref(key)) && unref(folders).length === 0
})
// the first load shows a loading state, later ones refresh the known folders silently
const isLoadingFirstTime = computed(() => {
  return navTreeStore.isLoading(unref(key)) && !navTreeStore.areFoldersKnown(unref(key))
})

const target = computed(() => {
  const { path, fileId } = resource
  return createLocationSpaces(
    'files-spaces-generic',
    createFileRouteOptions(space, { path, fileId })
  )
})

function expand() {
  expandFolder(space, resource.path)
}

function collapse() {
  navTreeStore.setExpanded(unref(key), false)
}

const hasVisibleChildren = computed(() => unref(isExpanded) && unref(folders).length > 0)

// folders can be dragged onto the folders and roots of the trees, the roots of spaces stay
const isDraggable = computed(() => !isSpaceResource(resource))
const { dragItem, startDrag } = useResourceDragSource()

function onDragStart(event: DragEvent) {
  // only the row itself is a drag source, like the rows of a resource view
  if (event.target !== event.currentTarget) {
    event.preventDefault()
    return
  }
  startDrag(event, { item: resource, resources: [resource], dataType: navTreeDragDataType })
}

const treeItem = useTemplateRef<InstanceType<typeof OcTreeItem>>('treeItem')
const row = computed(() => unref(treeItem)?.row ?? null)
// the drops of the whole tree, the node is the target. not for its own drag, which starts on it.
const navTreeDrop = useNavTreeDropContext()
const dropTarget = computed(() => ({ space, resource }))
const drop = computed(() => {
  return unref(dragItem) ? undefined : navTreeDrop.getDropTarget(unref(dropTarget))
})
// a drop can expand the collapsed node, to show a folder that got moved into it
const { isDropTargetActive, dropHint, dropListeners } = useDragDropTarget({
  drop,
  element: row,
  context: () => ({ expand: unref(isExpanded) ? undefined : expand })
})
watch(dropHint, (hint) => navTreeDrop.announce(hint))
const { dragOverExpandListeners } = useDragOverExpand({
  isAllowed: (event) => navTreeDrop.canExpandOnDragOver(event, unref(dropTarget)),
  isExpanded,
  expand
})

// both listen to the drag events of the row
const rowListeners = computed(() => {
  const listeners: Record<string, (event: DragEvent) => void> = { ...unref(dropListeners) }
  for (const [name, listener] of Object.entries(dragOverExpandListeners)) {
    const dropListener = listeners[name]
    listeners[name] = (event) => {
      dropListener?.(event)
      listener(event)
    }
  }
  return listeners
})
</script>
