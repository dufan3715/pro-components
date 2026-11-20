import { describe, expect, it, vi } from 'vitest';
import { computed, defineComponent, h, inject } from 'vue';
import { mount } from '@vue/test-utils';
import type * as HostFormContext from '@antdv-next/mobile/dist/form/context.js';

vi.mock('@antdv-next/mobile/dist/form/context.js', async importOriginal => {
  const actual = await importOriginal<typeof HostFormContext>();
  return { ...actual, formItemInputContextKey: undefined };
});

import { provideDisplayFormItemInputContext } from '../src/components/form/utils/formItemContext';

describe('弹层字段 FormItem 上下文兜底', () => {
  // AMC-01 [判别]: 宿主未导出 key 时按上下文形态识别注入点
  it('AMC-01 [判别]: 宿主未导出 key 时按上下文形态识别并覆盖校验回调', async () => {
    const actual = await vi.importActual<typeof HostFormContext>(
      '@antdv-next/mobile/dist/form/context.js'
    );
    const key = actual.formItemInputContextKey;
    const captured: { context?: any } = {};
    const onFieldChange = vi.fn();
    const onFieldBlur = vi.fn();
    const fakeContext = {
      status: computed(() => 'error' as const),
      id: computed(() => 'host-id'),
      onFieldChange,
      onFieldBlur,
      isFormItemInput: true,
    };

    const Grandchild = defineComponent({
      setup() {
        captured.context = inject(key);
        return () => h('span', { class: 'grandchild' });
      },
    });
    const Child = defineComponent({
      setup() {
        provideDisplayFormItemInputContext();
        return () => h(Grandchild);
      },
    });

    const wrapper = mount(Child, {
      global: { provide: { [key as symbol]: fakeContext } },
    });

    expect(wrapper.find('.grandchild').exists()).toBe(true);
    expect(captured.context?.isFormItemInput).toBe(true);
    expect(captured.context?.status.value).toBe('error');
    expect(captured.context?.id.value).toBeUndefined();
    captured.context?.onFieldChange();
    captured.context?.onFieldBlur();
    expect(onFieldChange).not.toHaveBeenCalled();
    expect(onFieldBlur).not.toHaveBeenCalled();
    wrapper.unmount();
  });
});
