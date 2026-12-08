import { defaultPlugins, mount } from '@opencloud-eu/web-test-helpers'
import { flushPromises, VueWrapper } from '@vue/test-utils'
import { defineComponent, ref } from 'vue'
import OcTree from './OcTree.vue'
import OcTreeItem from './OcTreeItem.vue'

const Tree = defineComponent({
  components: { OcTree, OcTreeItem },
  setup() {
    const selected = ref('b')
    const expanded = ref(false)
    return { selected, expanded }
  },
  template: `
    <oc-tree>
      <oc-tree-item
        :level="0"
        :posinset="1"
        :setsize="2"
        :is-expanded="expanded"
        :is-selected="selected === 'a'"
        @expand="expanded = true"
        @collapse="expanded = false"
        @select="selected = 'a'"
      >
        a
        <template #children>
          <oc-tree-item
            :level="1"
            :is-expandable="false"
            :is-selected="selected === 'a1'"
            @select="selected = 'a1'"
          >
            a1
          </oc-tree-item>
        </template>
      </oc-tree-item>
      <oc-tree-item
        :level="0"
        :posinset="2"
        :setsize="2"
        :is-expandable="false"
        :is-selected="selected === 'b'"
        @select="selected = 'b'"
      >
        b
      </oc-tree-item>
    </oc-tree>
  `
})

function items(wrapper: VueWrapper) {
  return wrapper.findAll<HTMLElement>('[role="treeitem"]')
}

function item(wrapper: VueWrapper, name: string) {
  return items(wrapper).find((i) => i.text() === name)
}

async function press(wrapper: VueWrapper, name: string, key: string) {
  const target = item(wrapper, name)
  target.element.focus()
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
  target.element.dispatchEvent(event)
  await flushPromises()
  return event
}

describe('OcTree', () => {
  let wrapper: VueWrapper

  beforeEach(async () => {
    wrapper = mount(Tree, { attachTo: document.body, global: { plugins: defaultPlugins() } })
    await flushPromises()
  })
  afterEach(() => {
    wrapper.unmount()
  })

  it('renders a tree of items with their position', () => {
    expect(wrapper.find('ul').attributes('role')).toBe('tree')
    expect(items(wrapper).map((i) => i.text())).toEqual(['a', 'b'])
    expect(item(wrapper, 'b').attributes()).toMatchObject({
      'aria-level': '1',
      'aria-posinset': '2',
      'aria-setsize': '2'
    })
  })
  it('only marks items that can have children as expandable', () => {
    expect(item(wrapper, 'a').attributes('aria-expanded')).toBe('false')
    expect(item(wrapper, 'b').attributes('aria-expanded')).toBeUndefined()
  })
  it('shows the children of an expanded item in a group owned by it', async () => {
    await wrapper.find('.oc-tree-item-toggle').trigger('click')

    expect(items(wrapper).map((i) => i.text())).toEqual(['a', 'a1', 'b'])
    const group = wrapper.find('[role="group"]')
    expect(item(wrapper, 'a').attributes('aria-owns')).toBe(group.attributes('id'))
    expect(item(wrapper, 'a1').attributes('aria-level')).toBe('2')
  })
  it('expands and collapses items with the arrow keys', async () => {
    await press(wrapper, 'a', 'ArrowRight')
    expect(item(wrapper, 'a').attributes('aria-expanded')).toBe('true')

    await press(wrapper, 'a', 'ArrowRight')
    expect(document.activeElement.textContent.trim()).toBe('a1')

    await press(wrapper, 'a1', 'ArrowLeft')
    expect(document.activeElement.textContent.trim()).toBe('a')

    await press(wrapper, 'a', 'ArrowLeft')
    expect(item(wrapper, 'a').attributes('aria-expanded')).toBe('false')
  })

  describe('selection', () => {
    it('marks the selected item, which is the tab stop', () => {
      expect(item(wrapper, 'b').attributes('aria-selected')).toBe('true')
      expect(item(wrapper, 'a').attributes('aria-selected')).toBe('false')
      expect(item(wrapper, 'b').element.tabIndex).toBe(0)
      expect(item(wrapper, 'a').element.tabIndex).toBe(-1)
    })
    it('selects an item on click', async () => {
      await item(wrapper, 'a').trigger('click')

      expect(item(wrapper, 'a').attributes('aria-selected')).toBe('true')
      expect(item(wrapper, 'b').attributes('aria-selected')).toBe('false')
    })
    it.each(['Enter', ' '])('selects the focused item with the key "%s"', async (key) => {
      const event = await press(wrapper, 'a', key)

      expect(item(wrapper, 'a').attributes('aria-selected')).toBe('true')
      expect(event.defaultPrevented).toBe(true)
    })
    it('moves the focus without changing the selection', async () => {
      await press(wrapper, 'b', 'ArrowUp')

      expect(document.activeElement.textContent.trim()).toBe('a')
      expect(item(wrapper, 'b').attributes('aria-selected')).toBe('true')
    })
  })

  describe('items with a route', () => {
    it('are links that cannot be selected', async () => {
      const linkWrapper = mount(
        {
          components: { OcTree, OcTreeItem },
          template: `<oc-tree><oc-tree-item :level="0" :to="{ path: '/a' }" is-current>a</oc-tree-item></oc-tree>`
        },
        {
          attachTo: document.body,
          global: { plugins: defaultPlugins(), renderStubDefaultSlot: true }
        }
      )
      await flushPromises()
      const link = linkWrapper.find('[role="treeitem"]')

      expect(link.attributes('aria-selected')).toBeUndefined()
      expect(link.attributes('aria-current')).toBe('location')
      const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
      link.element.dispatchEvent(event)
      expect(event.defaultPrevented).toBe(false)
      linkWrapper.unmount()
    })
  })
})
