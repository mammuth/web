import { defaultPlugins, mount } from '@opencloud-eu/web-test-helpers'
import OcTree from './OcTree.vue'

function getWrapper(attrs = {}) {
  return mount(OcTree, {
    attrs,
    slots: { default: '<li class="item" />' },
    global: { plugins: defaultPlugins() }
  })
}

describe('OcTree', () => {
  it('renders its items in a tree', () => {
    const wrapper = getWrapper()
    expect(wrapper.element.tagName).toBe('UL')
    expect(wrapper.attributes('role')).toBe('tree')
    expect(wrapper.find('.item').exists()).toBe(true)
  })
  it('passes attributes on to the tree', () => {
    const wrapper = getWrapper({ id: 'tree', 'aria-label': 'Folders' })
    expect(wrapper.attributes()).toMatchObject({ id: 'tree', 'aria-label': 'Folders' })
  })
  it('stays a tree whatever role gets passed', () => {
    const wrapper = getWrapper({ role: 'list' })
    expect(wrapper.attributes('role')).toBe('tree')
  })
})
