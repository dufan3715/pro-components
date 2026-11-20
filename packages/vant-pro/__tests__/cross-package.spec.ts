import { describe, expect, it, vi, afterEach } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { useForm } from '../src/components/form';
import ProForm from '../src/components/form/components/ProForm/index.vue';
import { useFormPopup } from '../src/components/form/hooks/useFormPopup';
import { asInternal } from './helpers/internal';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('跨包一致性 · vant-pro', () => {
  it('未知组件名的告警全生命周期仅一次 (M4)', async () => {
    const spy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const makeForm = () =>
      useForm({ v: '' }, [
        { path: 'v', label: '字段', component: 'no-such-comp-m4-vant' },
      ] as any);
    const w1 = mount(ProForm, {
      props: { form: makeForm() },
    });
    const w2 = mount(ProForm, {
      props: { form: makeForm() },
    });
    await flushPromises();
    const calls = spy.mock.calls.flat().map(String);
    const hits = calls.filter(c => c.includes('no-such-comp-m4-vant'));
    expect(hits.length).toBe(1);
    w1.unmount();
    w2.unmount();
  });

  it('open 未携带初值时清空上一次弹层的残留值', () => {
    const popup = useFormPopup(true);
    popup.open({ path: 'address', value: ['110000', '110100'] });
    expect(popup.value.value).toEqual(['110000', '110100']);

    // 连续打开另一个字段且不带初值：不得显示上一个字段的旧值
    popup.open({ path: 'birthday' });
    expect(popup.value.value).toBeUndefined();
    expect(asInternal(popup)._popupFieldPath.value).toBe('birthday');
  });

  it('open/dispose/open 流程下值语义不变', () => {
    const popup = useFormPopup(true);
    popup.open({ path: 'a', value: 1 });
    popup.dispose();
    expect(popup.value.value).toBeUndefined();
    expect(popup.visible.value).toBe(false);
    popup.open({ path: 'b', value: 2 });
    expect(popup.value.value).toBe(2);
  });

  // ----------------------------------------------------
  // [判别] 宿主标识键优先于 path：name 覆盖 path 作为字段标识
  // ----------------------------------------------------
  it('[判别] 宿主标识键优先于 path：name 覆盖 path，值绑定与字段查找共用同一标识', async () => {
    const form = useForm({ a: '', b: '' }, [
      { name: 'a', path: 'b', component: 'field' },
    ] as any);

    const wrapper = mount(ProForm, {
      props: { form },
      global: { stubs: { transition: false } },
    });
    await flushPromises();

    await wrapper.find('input').setValue('x');
    await flushPromises();

    // 渲染与取值按 name 解析出的标识
    expect(form.getFormData('a')).toBe('x');
    expect(form.getFormData('b')).toBe('');
    // 字段查找 API 与渲染标识一致
    expect(!!form.getField('a')).toBe(true);
    expect(!!form.getField('b')).toBe(false);

    wrapper.unmount();
  });
});
