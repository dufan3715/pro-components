import { describe, expect, it, vi, afterEach } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import ProForm from '../src/components/form/components/ProForm/index.vue';
import { useForm } from '../src/components/form/hooks/useForm';
import { useFormPopup } from '../src/components/form/hooks/useFormPopup';
import { asInternal } from './helpers/internal';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('跨包一致性 · antdv-next-mobile-pro', () => {
  // M4 [判别]: 未知组件名告警全生命周期仅一次
  it('未知组件名的告警全生命周期仅一次 (M4)', async () => {
    const spy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const makeForm = () =>
      useForm({ v: '' }, [
        { path: 'v', label: '字段', component: 'no-such-comp-m4-mobile' },
      ] as any);
    const w1 = mount(ProForm as any, { props: { form: makeForm() } });
    const w2 = mount(ProForm as any, { props: { form: makeForm() } });
    await flushPromises();

    const hits = spy.mock.calls
      .flat()
      .map(String)
      .filter(c => c.includes('no-such-comp-m4-mobile'));
    expect(hits.length).toBe(1);
    w1.unmount();
    w2.unmount();
  });

  // [判别]: 连续打开不同字段时清空上一字段的草稿值
  it('[判别]: open 未携带初值时清空上一次弹层的残留值', () => {
    const popup = useFormPopup(true);
    popup.open({ path: 'address', value: ['110000', '110100'] });
    expect(popup.value.value).toEqual(['110000', '110100']);

    popup.open({ path: 'birthday' });
    expect(popup.value.value).toBeUndefined();
    expect(asInternal(popup)._popupFieldPath.value).toBe('birthday');
  });

  // [判别]: dispose / open 流程下值语义不变
  it('[判别]: dispose 后重新打开不继承旧字段状态', () => {
    const popup = useFormPopup(true);
    popup.open({ path: 'a', value: 1 });
    popup.dispose();
    expect(popup.value.value).toBeUndefined();
    expect(popup.visible.value).toBe(false);

    popup.open({ path: 'b', value: 2 });
    expect(popup.value.value).toBe(2);
    expect(asInternal(popup)._popupFieldPath.value).toBe('b');
  });

  // [判别] 宿主标识键优先于 path：name 覆盖 path 作为字段标识
  it('[判别] 宿主标识键优先于 path：name 覆盖 path，值绑定与字段查找共用同一标识', async () => {
    const form = useForm({ a: '', b: '' }, [
      { name: 'a', path: 'b', component: 'input' },
    ] as any);
    const wrapper = mount(ProForm as any, {
      props: { form },
      global: { stubs: { transition: false } },
    });
    await flushPromises();

    await wrapper.find('input').setValue('x');
    await flushPromises();

    expect(form.getFormData('a')).toBe('x');
    expect(form.getFormData('b')).toBe('');
    expect(!!form.getField('a')).toBe(true);
    expect(!!form.getField('b')).toBe(false);
    wrapper.unmount();
  });

  // [判别]: 关闭期间保留内容，finishClose 后清理
  it('[判别]: cancel 后保留内容供关闭动画，finishClose 后清理', () => {
    const popup = useFormPopup(true);
    popup.open({ path: 'a', value: 1 });
    popup.cancel();

    expect(popup.visible.value).toBe(false);
    expect(asInternal(popup)._phase.value).toBe('closing');
    expect(asInternal(popup)._popupFieldPath.value).toBe('a');
    expect(popup.value.value).toBe(1);

    asInternal(popup)._finishClose();
    expect(asInternal(popup)._phase.value).toBe('idle');
    expect(asInternal(popup)._popupFieldPath.value).toBeUndefined();

    asInternal(popup)._openField({ path: 'b', value: 2, fieldId: 'b-field' });
    expect(asInternal(popup)._phase.value).toBe('open');
    expect(asInternal(popup)._activeFieldId.value).toBe('b-field');

    popup.dispose();
    expect(asInternal(popup)._phase.value).toBe('idle');
    expect(asInternal(popup)._popupFieldPath.value).toBeUndefined();
  });
});
