import { describe, it, expect, vi } from 'vitest';
import { defineComponent, h, nextTick } from 'vue';
import { flushPromises, mount } from '@vue/test-utils';
import ProComponentProvider from '../src/components/component-provider/components/index.vue';
import ProForm from '../src/components/form/components/ProForm/index.vue';
import { useForm } from '../src/components/form/hooks/useForm';
import type { Field } from '../src/components/form/types';
import { mountProForm } from './helpers/mount';
import { Select } from '../src/shared/ui';

const makeForm = (data: Record<string, any>, fields: Field[]) =>
  useForm(data, fields);

/** ProForm 宿主壳：便于在 Provider 内以 h() 渲染 */
const ProFormWithForm = defineComponent({
  props: { form: { type: Object, required: true } },
  setup(props) {
    return () => h(ProForm as any, { form: props.form });
  },
});

describe('BaseField 字段渲染测试 (antdv-next-mobile-pro)', () => {
  // ----------------------------------------------------
  // AMP-21 [判别]: valueFormatter 读写转换
  // ----------------------------------------------------
  it('AMP-21 [判别]: valueFormatter 的 get 转换展示值，set 转换写回值', async () => {
    const fields: Field[] = [
      {
        path: 'code',
        label: '编码',
        component: 'input',
        valueFormatter: {
          get: (val: any) => (val ? String(val).toUpperCase() : ''),
          set: (val: any) => String(val ?? '').toLowerCase(),
        },
      },
    ];
    const form = makeForm({ code: 'abc' }, fields);
    const { wrapper } = mountProForm({ form });
    await flushPromises();

    expect((wrapper.find('input').element as HTMLInputElement).value).toBe(
      'ABC'
    );

    await wrapper.find('input').setValue('XYZ');
    await nextTick();
    expect(form.getFormData('code')).toBe('xyz');
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-22 [判别]: 自定义组件接收字段值与路径
  // ----------------------------------------------------
  it('AMP-22 [判别]: component 传入组件对象时，控件接收 value 与 path', async () => {
    const captured: any[] = [];
    const CustomControl = defineComponent({
      props: {
        value: { type: String, default: '' },
        path: { type: String, default: '' },
      },
      emits: ['update:value'],
      setup(props) {
        captured.push(props);
        return () =>
          h('div', { class: 'custom-control' }, `${props.path}:${props.value}`);
      },
    });

    const { wrapper, form } = mountProForm({
      initialData: { nick: '张三' },
      fields: [
        { path: 'nick', label: '昵称', component: CustomControl as any },
      ],
    });
    await flushPromises();

    expect(wrapper.find('.custom-control').text()).toBe('nick:张三');
    expect(captured.length).toBeGreaterThan(0);

    form!.setFormData('nick', '李四');
    await flushPromises();
    expect(wrapper.find('.custom-control').text()).toBe('nick:李四');
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-23 [判别]: 控件插槽透传
  // ----------------------------------------------------
  it('AMP-23 [判别]: 字段 slots 中非 FormItem 插槽透传给控件', async () => {
    const { wrapper } = mountProForm({
      initialData: { name: '' },
      fields: [
        {
          path: 'name',
          label: '姓名',
          component: 'input',
          slots: {
            suffix: () => [h('span', { class: 'suffix-slot' }, '元')],
            label: () => [h('em', { class: 'label-slot' }, '自定义标签')],
          },
        },
      ],
    });
    await flushPromises();

    expect(wrapper.find('.suffix-slot').text()).toBe('元');
    expect(wrapper.find('.label-slot').text()).toBe('自定义标签');
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-24 [判别]: componentVars 注入与字段覆盖
  // ----------------------------------------------------
  it('AMP-24 [判别]: Provider 的 componentVars 注入控件默认属性，字段属性优先', async () => {
    const fields: Field[] = [
      { path: 'a', label: 'A', component: 'input' },
      { path: 'b', label: 'B', component: 'input', maxlength: 5 },
    ];
    const form = makeForm({ a: '', b: '' }, fields);
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              ProComponentProvider as any,
              {
                componentVars: { input: { maxlength: 30, allowClear: false } },
              },
              {
                default: () => h(ProFormWithForm, { form }),
              }
            );
        },
      }),
      { global: { stubs: { transition: false } } }
    );
    await flushPromises();

    expect(fields[0].getComponentComputedProps?.()).toMatchObject({
      maxlength: 30,
      allowClear: false,
    });
    expect(fields[1].getComponentComputedProps?.()).toMatchObject({
      maxlength: 5,
    });
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-25 [判别]: 占位符兜底
  // ----------------------------------------------------
  it('AMP-25 [判别]: 未显式设置 placeholder 时按组件名兜底宿主文案', async () => {
    const fields: Field[] = [
      { path: 'a', label: 'A', component: 'input' },
      { path: 'b', label: 'B', component: 'select' },
      { path: 'c', label: 'C', component: 'date-picker' },
      { path: 'd', label: 'D', component: 'rate' },
    ];
    const form = makeForm({ a: '', b: undefined, c: undefined, d: 0 }, fields);
    const wrapper = mount(ProComponentProvider, {
      slots: { default: () => h(ProForm, { form }) },
      global: { stubs: { transition: false } },
    });
    await flushPromises();

    expect(fields[0].getComponentComputedProps?.()).toMatchObject({
      placeholder: '请输入',
    });
    expect(fields[1].getComponentComputedProps?.()).not.toHaveProperty(
      'placeholder'
    );
    expect(fields[2].getComponentComputedProps?.()).not.toHaveProperty(
      'placeholder'
    );
    expect(wrapper.find('.am-select').text()).toContain('请选择');
    expect(wrapper.find('.am-date-picker').text()).toContain('请选择日期');
    expect(fields[3].getComponentComputedProps?.()).not.toHaveProperty(
      'placeholder'
    );
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-26 [判别]: modelProp 字段级覆盖
  // ----------------------------------------------------
  it('AMP-26 [判别]: 字段级 modelProp 改变双向绑定通道', async () => {
    const CustomControl = defineComponent({
      props: {
        checked: { type: Boolean, default: false },
        value: { type: Boolean, default: false },
      },
      emits: ['update:checked', 'update:value'],
      setup(props, { emit }) {
        return () =>
          h(
            'button',
            {
              class: 'custom-toggle',
              onClick: () => emit('update:checked' as any, true),
            },
            String(props.checked)
          );
      },
    });
    const fields: Field[] = [
      {
        path: 'flag',
        label: '标记',
        component: CustomControl as any,
        modelProp: 'checked',
      },
    ];
    const form = makeForm({ flag: false }, fields);
    const { wrapper } = mountProForm({ form });
    await flushPromises();

    expect(wrapper.find('.custom-toggle').text()).toBe('false');
    await wrapper.find('.custom-toggle').trigger('click');
    await flushPromises();
    expect(form.getFormData('flag')).toBe(true);
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-27 [判别]: 禁用默认值回退
  // ----------------------------------------------------
  it('AMP-27 [判别]: 未声明 disabled 时不下发该键，回退宿主禁用上下文', async () => {
    const fields: Field[] = [{ path: 'a', label: 'A', component: 'input' }];
    const form = makeForm({ a: '' }, fields);
    const { wrapper } = mountProForm({ form });
    await flushPromises();

    expect(fields[0].getComponentComputedProps?.()).not.toHaveProperty(
      'disabled'
    );
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-29 [判别]: signature 无 v-model，confirm 仅透传
  // ----------------------------------------------------
  it('AMP-29 [判别]: signature 字段不绑定 v-model，confirm 事件透传给用户', async () => {
    const onConfirm = vi.fn();
    const fields: Field[] = [
      {
        path: 'sign',
        label: '签名',
        component: 'signature',
        onConfirm,
      } as Field,
    ];
    const form = makeForm({ sign: '' }, fields);
    const { wrapper } = mountProForm({ form });
    await flushPromises();

    expect(fields[0].getComponentComputedProps?.()).not.toHaveProperty('value');
    const signature = wrapper.findComponent({ name: 'AmSignature' });
    expect(signature.exists()).toBe(true);

    const payload = { image: 'data:image/png;base64,AAA' };
    signature.vm.$emit('confirm', payload);
    await nextTick();
    expect(onConfirm).toHaveBeenCalledWith(payload);
    expect(form.getFormData('sign')).toBe('');
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-99 [判别]: signature 显式 popup 自动写草稿并确认
  // ----------------------------------------------------
  it('AMP-99 [判别]: signature 显式 popup 允许用户管理草稿与关闭', async () => {
    const formRef: { current?: any } = {};
    const fields: Field[] = [
      {
        path: 'sign',
        label: '签名',
        component: 'signature',
        popup: { getContainer: false },
        onConfirm: (result: any) => {
          formRef.current.formPopup.updateValue(result?.image ?? '');
        },
      } as Field,
    ];
    const form = makeForm({ sign: '' }, fields);
    formRef.current = form;
    const { wrapper } = mountProForm({ form });
    await flushPromises();

    await wrapper.find('.pro-field-display').trigger('click');
    await flushPromises();
    const signature = wrapper.findComponent({ name: 'AmSignature' });
    expect(signature.exists()).toBe(true);
    signature.vm.$emit('confirm', { image: 'USER-SIGN' });
    await nextTick();
    await wrapper.find('.pro-field-popup-confirm').trigger('click');
    await flushPromises();

    expect(form.getFormData('sign')).toBe('USER-SIGN');
    expect(form.formPopup.visible.value).toBe(false);
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-101 [判别]: 弹层模式下 getComponentRef 返回真实控件
  // ----------------------------------------------------
  it('AMP-101 [判别]: 弹层模式下 getComponentRef 返回真实控件', async () => {
    const fields: Field[] = [
      {
        path: 'city',
        label: '城市',
        component: 'select',
        popup: { getContainer: false },
        options: [{ label: 'A', value: 'a' }],
      } as Field,
    ];
    const form = makeForm({ city: [] }, fields);
    const { wrapper } = mountProForm({ form });
    await flushPromises();

    await wrapper.find('.pro-field-display').trigger('click');
    await flushPromises();
    const select = wrapper.findComponent(Select);
    expect(select.exists()).toBe(true);
    expect(typeof (fields[0].getComponentRef?.() as any)?.toggle).toBe(
      'function'
    );
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-28 [判别]: 控件组件属性剔除内部键
  // ----------------------------------------------------
  it('AMP-28 [判别]: 内部键 modelProp/valueFormatter/componentClass 不落到控件属性', async () => {
    const fields: Field[] = [
      {
        path: 'a',
        label: 'A',
        component: 'input',
        modelProp: 'value',
        valueFormatter: (val: any) => val,
        componentClass: 'custom-input',
        componentStyle: { color: 'red' },
      },
    ];
    const form = makeForm({ a: '' }, fields);
    const { wrapper } = mountProForm({ form });
    await flushPromises();

    const props = fields[0].getComponentComputedProps?.() as any;
    expect(props).not.toHaveProperty('modelProp');
    expect(props).not.toHaveProperty('valueFormatter');
    expect(props).not.toHaveProperty('componentClass');
    expect(props).not.toHaveProperty('componentStyle');
    expect(props.class).toBe('custom-input');
    expect(props.style).toEqual({ color: 'red' });
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-93 [判别]: calendar 默认值渲染触发器
  // ----------------------------------------------------
  it('AMP-93 [判别]: calendar 默认开启 poppable/trigger，字段渲染可点击触发器', async () => {
    const form = makeForm({ birthday: '' }, [
      { path: 'birthday', label: '生日', component: 'calendar' },
    ]);
    const { wrapper } = mountProForm({ form });
    await flushPromises();

    expect(wrapper.find('.am-calendar-trigger').exists()).toBe(true);
    wrapper.unmount();
  });
});
