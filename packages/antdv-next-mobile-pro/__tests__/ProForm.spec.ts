import { describe, it, expect, vi } from 'vitest';
import { defineComponent, h, nextTick, ref, shallowRef } from 'vue';
import { flushPromises, mount } from '@vue/test-utils';
import ProForm from '../src/components/form/components/ProForm/index.vue';
import ProComponentProvider from '../src/components/component-provider/components/index.vue';
import { Form as AmForm } from '../src/shared/ui';
import { useForm } from '../src/components/form/hooks/useForm';
import type { Field } from '../src/components/form/types';
import { createBasicFields, createNestedFields } from './helpers/fixtures';
import { mountProForm } from './helpers/mount';

const settle = async () => {
  await flushPromises();
  await new Promise(resolve => setTimeout(resolve, 0));
  await flushPromises();
};

describe('ProForm 组件测试 (antdv-next-mobile-pro)', () => {
  // ----------------------------------------------------
  // AMP-01 [判别]: 字段渲染与双向绑定
  // ----------------------------------------------------
  it('AMP-01 [判别]: 按 fields 渲染 FormItem 并把控件值绑定到 formData', async () => {
    const { wrapper, form } = mountProForm({
      initialData: { name: '张三', age: 12, agree: true },
      fields: createBasicFields(),
    });
    await flushPromises();

    expect(wrapper.findAll('.am-form-item')).toHaveLength(3);
    expect(wrapper.find('.am-form-item-label-text').text()).toBe('姓名');
    expect((wrapper.find('input').element as HTMLInputElement).value).toBe(
      '张三'
    );

    form!.setFormData('name', '李四');
    await flushPromises();
    expect((wrapper.find('input').element as HTMLInputElement).value).toBe(
      '李四'
    );
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-02 [判别]: 未传 form 时自建表单实例
  // ----------------------------------------------------
  it('AMP-02 [判别]: 未传 form 时自建表单实例，下游 useForm(false) 可正常读写数据', async () => {
    const { wrapper } = mountProForm({
      slots: {
        default: () =>
          h({
            setup() {
              const innerForm = useForm(false);
              innerForm.setFormData('autoField', 'autoVal');
              return () =>
                h(
                  'div',
                  { class: 'inner-probe' },
                  innerForm.getFormData('autoField')
                );
            },
          }),
      },
    });

    await flushPromises();
    expect(wrapper.find('.inner-probe').text()).toBe('autoVal');
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-03 [判别]: 运行期替换 :form 时下游代理至最新实例
  // ----------------------------------------------------
  it('AMP-03 [判别]: 运行期替换 :form prop 时，子组件读写始终代理至最新 form 实例', async () => {
    const form1 = useForm({ username: 'Alice' }, [
      { path: 'username', component: 'input' },
    ]);
    const form2 = useForm({ username: 'Bob' }, [
      { path: 'username', component: 'input' },
    ]);

    const currentForm = shallowRef(form1);
    const host = mount(
      defineComponent({
        setup() {
          return () => h(ProForm as any, { form: currentForm.value });
        },
      }),
      { global: { stubs: { transition: false } } }
    );

    await flushPromises();
    expect((host.find('input').element as HTMLInputElement).value).toBe(
      'Alice'
    );

    currentForm.value = form2;
    await nextTick();
    await flushPromises();

    expect((host.find('input').element as HTMLInputElement).value).toBe('Bob');
    expect(form2.formRef.value).toBeTruthy();
    host.unmount();
  });

  // ----------------------------------------------------
  // AMP-04 [判别]: 校验与提交事件
  // ----------------------------------------------------
  it('AMP-04 [判别]: 校验失败触发 finishFailed，通过后触发 finish 并携带表单值', async () => {
    const onFinishFailed = vi.fn();
    const onFinish = vi.fn();
    const { wrapper, form } = mountProForm({
      initialData: { name: '', age: 12, agree: true },
      fields: createBasicFields(),
      props: { onFinishFailed, onFinish },
    });

    await settle();
    await wrapper.find('form').trigger('submit');
    await settle();

    expect(onFinishFailed).toHaveBeenCalledTimes(1);
    expect(onFinishFailed.mock.calls[0][0].errorFields[0].errors[0]).toBe(
      '请输入姓名'
    );
    expect(wrapper.find('.am-form-item-explain-error').text()).toBe(
      '请输入姓名'
    );

    form!.setFormData('name', '张三');
    await settle();
    await wrapper.find('form').trigger('submit');
    await settle();

    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish.mock.calls[0][0]).toMatchObject({ name: '张三', age: 12 });
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-05 [判别]: 表单级禁用下发
  // ----------------------------------------------------
  it('AMP-05 [判别]: 表单级 disabled 下发给所有控件', async () => {
    const fields = createBasicFields();
    const { wrapper } = mountProForm({
      initialData: { name: '张三', age: 12, agree: true },
      fields,
      props: { disabled: true },
    });
    await flushPromises();

    expect(wrapper.find('.am-form').classes()).toContain('am-form-disabled');
    expect(fields[0].getComponentComputedProps?.()).toMatchObject({
      disabled: true,
    });
    expect(fields[1].getComponentComputedProps?.()).toMatchObject({
      disabled: true,
    });
    expect((wrapper.find('input').element as HTMLInputElement).disabled).toBe(
      true
    );
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-06 [判别]: hidden 字段过滤
  // ----------------------------------------------------
  it('AMP-06 [判别]: hidden 字段不渲染，formData 中的值保留', async () => {
    const fields: Field[] = [
      { path: 'name', label: '姓名', component: 'input' },
      { path: 'secret', label: '隐藏项', component: 'input', hidden: true },
    ];
    const { wrapper, form } = mountProForm({
      initialData: { name: '张三', secret: 'keep' },
      fields,
    });
    await flushPromises();

    expect(wrapper.findAll('.am-form-item')).toHaveLength(1);
    expect(form!.getFormData('secret')).toBe('keep');
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-07 [判别]: 默认插槽与宿主 Form 属性透传
  // ----------------------------------------------------
  it('AMP-07 [判别]: 默认插槽渲染额外内容，header/footer 属性透传给宿主 Form', async () => {
    const { wrapper } = mountProForm({
      initialData: { name: '张三', age: 12, agree: true },
      fields: createBasicFields(),
      props: { header: '基础信息', footer: '底部区域' },
      slots: { default: () => h('div', { class: 'extra' }, '额外内容') },
    });
    await flushPromises();

    expect(wrapper.find('.am-form-header').text()).toBe('基础信息');
    expect(wrapper.find('.am-form-footer').text()).toBe('底部区域');
    expect(wrapper.find('.extra').text()).toBe('额外内容');
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-08 [判别]: 嵌套 fields 深层路径绑定
  // ----------------------------------------------------
  it('AMP-08 [判别]: 嵌套 fields 递归渲染并把深层路径写入 formData', async () => {
    const { wrapper, form } = mountProForm({
      initialData: { user: { name: '张三', address: { city: '杭州' } } },
      fields: createNestedFields(),
    });
    await flushPromises();

    const inputs = wrapper.findAll('input');
    expect(inputs).toHaveLength(2);
    expect((inputs[0].element as HTMLInputElement).value).toBe('张三');
    expect((inputs[1].element as HTMLInputElement).value).toBe('杭州');

    form!.setFormData('user.address.city', '宁波');
    await flushPromises();
    expect(
      (wrapper.findAll('input')[1].element as HTMLInputElement).value
    ).toBe('宁波');
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-09 [判别]: 具名插槽覆盖控件渲染
  // ----------------------------------------------------
  it('AMP-09 [判别]: 以 path 命名的插槽优先于 component 渲染，并接收字段作用域', async () => {
    const received: any[] = [];
    const { wrapper, form } = mountProForm({
      initialData: { name: '张三' },
      fields: [{ path: 'name', label: '姓名', component: 'input' }],
      slots: {
        name: (scope: any) => {
          received.push(scope);
          return h('div', { class: 'slot-name' }, String(scope.value));
        },
      },
    });
    await flushPromises();

    expect(wrapper.find('.slot-name').text()).toBe('张三');
    expect(received[0].path).toBe('name');
    expect(received[0].disabled).toBeUndefined();

    form!.setFormData('name', '李四');
    await flushPromises();
    expect(wrapper.find('.slot-name').text()).toBe('李四');
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-10 [判别]: 字段标识解析为宿主 FormItem name
  // ----------------------------------------------------
  it('AMP-10 [判别]: 字段 path 作为 FormItem 的 name，按 name 校验可被宿主 Form 识别', async () => {
    const { wrapper, form } = mountProForm({
      initialData: { profile: { nick: '' } },
      fields: [
        {
          path: 'profile.nick',
          label: '昵称',
          component: 'input',
          rules: [{ required: true, message: '请输入昵称' }],
        },
      ],
    });
    await flushPromises();

    await expect(form!.formRef.value!.validate()).rejects.toMatchObject({
      errorFields: [
        expect.objectContaining({
          name: ['profile', 'nick'],
          errors: ['请输入昵称'],
        }),
      ],
    });

    form!.setFormData('profile.nick', '小王');
    await expect(form!.formRef.value!.validate()).resolves.toMatchObject({
      profile: { nick: '小王' },
    });
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-11 [判别]: Provider 注入的 pro-form 默认属性
  // ----------------------------------------------------
  it('AMP-11 [判别]: ProComponentProvider 的 pro-form 默认属性下发给宿主 Form', async () => {
    const form = useForm({ name: '张三' }, [
      { path: 'name', label: '姓名', component: 'input' },
    ]);
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              ProComponentProvider as any,
              { componentVars: { 'pro-form': { layout: 'vertical' } } },
              { default: () => h(ProForm as any, { form }) }
            );
        },
      }),
      { global: { stubs: { transition: false } } }
    );
    await flushPromises();

    expect(wrapper.find('.am-form').classes()).toContain('am-form-vertical');
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-12 [判别]: 字段实例访问器
  // ----------------------------------------------------
  it('AMP-12 [判别]: 字段对象上可读取 FormItem 与控件实例访问器', async () => {
    const fields: Field[] = [
      {
        path: 'name',
        label: '姓名',
        component: 'input',
        extraProps: { role: 'primary' },
      },
    ];
    const { wrapper } = mountProForm({
      initialData: { name: '张三' },
      fields,
    });
    await flushPromises();

    expect(typeof fields[0].getFormItemRef).toBe('function');
    expect(typeof fields[0].getComponentRef).toBe('function');
    expect(fields[0].getComponentComputedProps?.()).toMatchObject({
      maxlength: 100,
    });
    expect(typeof (fields[0].getFormItemRef?.() as any)?.validate).toBe(
      'function'
    );
    expect(typeof (fields[0].getComponentRef?.() as any)?.focus).toBe(
      'function'
    );
    expect((fields[0] as any).extraProps).toEqual({ role: 'primary' });
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-13 [判别]: 告警去重
  // ----------------------------------------------------
  it('AMP-13 [判别]: 未识别组件名仅告警一次并跳过渲染', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const fields: Field[] = [
      { path: 'unknown', label: '未知', component: 'not-exist' as any },
      { path: 'unknown2', label: '未知2', component: 'not-exist' as any },
    ];
    const { wrapper } = mountProForm({
      initialData: { unknown: 'a', unknown2: 'b' },
      fields,
    });
    await flushPromises();

    const messages = warnSpy.mock.calls.map(args => String(args[0]));
    expect(
      messages.filter(msg => msg.includes('未识别的组件类型 "not-exist"'))
    ).toHaveLength(1);
    expect(wrapper.findAll('not-exist')).toHaveLength(0);
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-14 [判别]: 自定义容器包裹
  // ----------------------------------------------------
  it('AMP-14 [判别]: formItemContainer 包裹字段单元格，componentContainer 包裹控件', async () => {
    const { wrapper } = mountProForm({
      initialData: { name: '张三' },
      fields: [
        {
          path: 'name',
          label: '姓名',
          component: 'input',
          formItemContainer: defineComponent({
            props: { path: { type: String, default: '' } },
            setup:
              (props, { slots }) =>
              () =>
                h('section', { class: 'cell-wrap', 'data-path': props.path }, [
                  slots.default?.(),
                ]),
          }),
          componentContainer: defineComponent({
            setup:
              (_props, { slots }) =>
              () =>
                h('span', { class: 'control-wrap' }, [slots.default?.()]),
          }),
        },
      ],
    });
    await flushPromises();

    expect(wrapper.find('.cell-wrap').attributes('data-path')).toBe('name');
    expect(wrapper.find('.control-wrap').exists()).toBe(true);
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-15 [判别]: 输入触发 change 校验
  // ----------------------------------------------------
  it('AMP-15 [判别]: 控件输入后按 change 触发校验并清除错误', async () => {
    const { wrapper } = mountProForm({
      initialData: { name: '' },
      fields: [
        {
          path: 'name',
          label: '姓名',
          component: 'input',
          rules: [{ required: true, message: '请输入姓名' }],
        },
      ],
    });
    await flushPromises();

    await wrapper.find('form').trigger('submit');
    await settle();
    expect(wrapper.find('.am-form-item-explain-error').exists()).toBe(true);

    await wrapper.find('input').setValue('张三');
    await settle();
    expect(wrapper.find('.am-form-item-explain-error').exists()).toBe(false);
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-16 [判别]: 字段级禁用覆盖表单级
  // ----------------------------------------------------
  it('AMP-16 [判别]: 字段级 disabled 覆盖表单级，未声明字段继承表单禁用', async () => {
    const fields: Field[] = [
      { path: 'name', label: '姓名', component: 'input', disabled: false },
      { path: 'age', label: '年龄', component: 'input-number' },
    ];
    const { wrapper } = mountProForm({
      initialData: { name: '', age: 1 },
      fields,
      props: { disabled: true },
    });
    await flushPromises();

    expect(fields[0].getComponentComputedProps?.()).toMatchObject({
      disabled: false,
    });
    expect(fields[1].getComponentComputedProps?.()).toMatchObject({
      disabled: true,
    });
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-17 [判别]: Form 实例方法桥接
  // ----------------------------------------------------
  it('AMP-17 [判别]: form.formRef 绑定宿主 Form 实例并可调用 setFieldsValue / resetFields', async () => {
    const { wrapper, form } = mountProForm({
      initialData: { name: '张三', age: 12, agree: true },
      fields: createBasicFields(),
      props: { name: 'user' },
    });
    await flushPromises();

    expect(form!.formRef.value).toBeTruthy();
    form!.formRef.value!.setFieldsValue({ name: '李四' });
    await flushPromises();
    expect((wrapper.find('input').element as HTMLInputElement).value).toBe(
      '李四'
    );

    form!.formRef.value!.resetFields();
    await flushPromises();
    expect((wrapper.find('input').element as HTMLInputElement).value).toBe(
      '张三'
    );
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-18 [判别]: switch 模型通道
  // ----------------------------------------------------
  it('AMP-18 [判别]: switch 字段按 checked 通道双向绑定', async () => {
    const { wrapper, form } = mountProForm({
      initialData: { agree: false },
      fields: [{ path: 'agree', label: '同意', component: 'switch' }],
    });
    await flushPromises();

    expect(wrapper.find('.am-switch').classes()).not.toContain(
      'am-switch-checked'
    );
    await wrapper.find('.am-switch').trigger('click');
    await settle();
    expect(form!.getFormData('agree')).toBe(true);
    expect(wrapper.find('.am-switch').classes()).toContain('am-switch-checked');

    form!.setFormData('agree', false);
    await flushPromises();
    expect(wrapper.find('.am-switch').classes()).not.toContain(
      'am-switch-checked'
    );
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-19 [判别]: 表单重挂载契约
  // ----------------------------------------------------
  it('AMP-19 [判别]: 替换 form 实例后整棵表单子树重新挂载，控件状态重置', async () => {
    const form1 = useForm({ name: 'A' }, [
      { path: 'name', component: 'input' },
    ]);
    const form2 = useForm({ name: 'B' }, [
      { path: 'name', component: 'input' },
    ]);
    const currentForm = shallowRef(form1);
    let mountCount = 0;
    const Probe = defineComponent({
      setup() {
        mountCount += 1;
        return () => h('div', {});
      },
    });
    const host = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              ProForm as any,
              { form: currentForm.value },
              { default: () => h(Probe) }
            );
        },
      }),
      { global: { stubs: { transition: false } } }
    );
    await flushPromises();
    expect(mountCount).toBe(1);

    currentForm.value = form2;
    await nextTick();
    await flushPromises();
    expect(mountCount).toBe(2);
    host.unmount();
  });

  // ----------------------------------------------------
  // AMP-20 [判别]: formKey 隔离同一实例
  // ----------------------------------------------------
  it('AMP-20 [判别]: 同一 form 实例重复渲染不触发重挂载', async () => {
    const form = useForm({ name: 'A' }, [{ path: 'name', component: 'input' }]);
    const trigger = ref(0);
    let mountCount = 0;
    const Probe = defineComponent({
      setup() {
        mountCount += 1;
        return () => h('div', {});
      },
    });
    const wrapper = mount(
      defineComponent({
        setup() {
          return () => [
            h(ProForm as any, { form }, { default: () => h(Probe) }),
            h('span', { class: 'tick' }, String(trigger.value)),
          ];
        },
      }),
      { global: { stubs: { transition: false } } }
    );
    await flushPromises();
    trigger.value += 1;
    await flushPromises();
    expect(wrapper.find('.tick').text()).toBe('1');

    expect(mountCount).toBe(1);
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-94 [判别]: pro-form 默认 scrollToFirstError
  // ----------------------------------------------------
  it('AMP-94 [判别]: ProForm 默认向宿主 Form 下发 scrollToFirstError', async () => {
    const { wrapper } = mountProForm({
      initialData: { name: '' },
      fields: [{ path: 'name', label: '姓名', component: 'input' }],
    });
    await flushPromises();

    const hostForm = wrapper.findComponent(AmForm);
    expect(hostForm.props('scrollToFirstError')).toBe(true);
    expect(hostForm.props('contentAlign')).toBe('end');
    wrapper.unmount();
  });
});
