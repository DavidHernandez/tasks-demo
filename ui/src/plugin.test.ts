import { mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vitest';
import { defineComponent, h } from 'vue';
import UiLink from './components/UiLink.vue';
import { useTasksUi } from './plugin';
import { mountWithUi } from './testing';

function mountLink(props: Record<string, unknown> = {}) {
  return mountWithUi(UiLink, {
    props: { href: '#/task/WEB-0001', ...props },
    slots: { default: 'WEB-0001' },
  });
}

/** Clicks the link and answers whether the browser would still follow it. */
function click(link: HTMLElement, init: MouseEventInit = {}): boolean {
  const event = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ...init });
  link.dispatchEvent(event);
  return !event.defaultPrevented;
}

describe('links', () => {
  it("renders a real anchor with the host's href", () => {
    const { wrapper } = mountLink();
    expect(wrapper.element.tagName).toBe('A');
    expect(wrapper.attributes('href')).toBe('#/task/WEB-0001');
    expect(wrapper.text()).toBe('WEB-0001');
  });

  it('Plain click navigates in the app: calls navigate and stops the page load', () => {
    const { wrapper, navigate } = mountLink();
    expect(click(wrapper.element as HTMLElement)).toBe(false);
    expect(navigate).toHaveBeenCalledWith('#/task/WEB-0001');
  });

  it.each([
    ['Ctrl', { ctrlKey: true }],
    ['Meta', { metaKey: true }],
    ['Shift', { shiftKey: true }],
    ['Alt', { altKey: true }],
    ['middle button', { button: 1 }],
  ])('Modified click left to the browser: %s', (_name, init) => {
    const { wrapper, navigate } = mountLink();
    expect(click(wrapper.element as HTMLElement, init)).toBe(true);
    expect(navigate).not.toHaveBeenCalled();
  });

  it('leaves a link with a target to the browser', () => {
    const { wrapper, navigate } = mountLink({ target: '_blank' });
    expect(click(wrapper.element as HTMLElement)).toBe(true);
    expect(navigate).not.toHaveBeenCalled();
  });
});

let context: ReturnType<typeof useTasksUi> | null = null;
const Probe = defineComponent({
  setup() {
    context = useTasksUi();
    return () => h('div');
  },
});

describe('installing', () => {
  it('fails with a clear error when the plugin is missing', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(() => mount(Probe)).toThrow(/createTasksUi/);
  });

  it('defaults to the browser confirm', async () => {
    mountWithUi(Probe);
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    expect(await context!.confirm('Sure?')).toBe(true);
    expect(confirm).toHaveBeenCalledWith('Sure?');
    confirm.mockRestore();
  });
});
