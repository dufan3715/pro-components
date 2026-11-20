import { describe, it, expect, vi } from 'vitest';
import { defineComponent, h, nextTick, shallowRef } from 'vue';
import { flushPromises, mount } from '@vue/test-utils';
import ProComponentProvider from '../src/components/component-provider/components/index.vue';
import ProForm from '../src/components/form/components/ProForm/index.vue';
import { useForm } from '../src/components/form/hooks/useForm';
import { INJECT_CONFIG } from '../src/components/component-provider/constants';
import type { Field } from '../src/components/form/types';
import { Input } from '../src/shared/ui';
import { mountProForm } from './helpers/mount';
import { asInternal } from './helpers/internal';

const settle = async () => {
  await flushPromises();
  await new Promise(resolve => setTimeout(resolve, 0));
  await flushPromises();
};

/** 弹层字段默认就地渲染，便于断言弹层内容 */
const popupFalse = { getContainer: false } as const;

const createHobbyField = (extra: Partial<Field> = {}): Field =>
  ({
    path: 'hobbies',
    label: '爱好',
    component: 'checkbox-group',
    options: ['阅读', '运动', '音乐'],
    popup: { ...popupFalse },
    ...extra,
  }) as Field;

const createSelectField = (extra: Partial<Field> = {}): Field =>
  ({
    path: 'skill',
    label: '技能',
    component: 'select',
    options: [
      { label: '前端', value: 'fe' },
      { label: '后端', value: 'be' },
    ],
    popup: { ...popupFalse },
    ...extra,
  }) as Field;

const triggerInput = (wrapper: any) =>
  wrapper.find('.pro-field-display input').element as HTMLInputElement;

describe('字段级 Popup 测试 (antdv-next-mobile-pro)', () => {
  // ----------------------------------------------------
  // AMP-60 [判别]: 单元格触发与展示文本
  // ----------------------------------------------------
  it('AMP-60 [判别]: 弹层字段在单元格渲染只读展示文本，弹层内容未打开时不渲染', async () => {
    const fields = [
      createHobbyField({
        displayFormatter: (val: any) =>
          Array.isArray(val) ? val.join('、') : '',
      }),
    ];
    const form = useForm({ hobbies: ['阅读'] }, fields);
    const { wrapper } = mountProForm({ form });
    await flushPromises();

    expect(triggerInput(wrapper).value).toBe('阅读');
    expect(triggerInput(wrapper).readOnly).toBe(true);
    expect(wrapper.find('.pro-field-popup-header').exists()).toBe(false);
    expect(wrapper.find('.am-checkbox-group').exists()).toBe(false);
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-61 [判别]: 打开弹层后渲染真实控件
  // ----------------------------------------------------
  it('AMP-61 [判别]: 点击单元格后弹层内渲染真实控件，并回显字段当前值', async () => {
    const form = useForm({ hobbies: ['阅读'] }, [
      createHobbyField({
        displayFormatter: (val: any) =>
          Array.isArray(val) ? val.join('、') : '',
      }),
    ]);
    const { wrapper } = mountProForm({ form });
    await flushPromises();

    await wrapper.find('.pro-field-display').trigger('click');
    await settle();

    expect(wrapper.find('.pro-field-popup-header').exists()).toBe(true);
    expect(wrapper.find('.am-checkbox-group').exists()).toBe(true);
    expect(
      wrapper
        .findAll('.am-checkbox-input')
        .map(input => input.attributes('aria-checked'))
    ).toEqual(['true', 'false', 'false']);
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-62 [判别]: 取消丢弃草稿
  // ----------------------------------------------------
  it('AMP-62 [判别]: 弹层内改动在取消后丢弃，formData 与展示文本保持原值', async () => {
    const fields = [
      createHobbyField({
        displayFormatter: (val: any) =>
          Array.isArray(val) ? val.join('、') : '',
      }),
    ];
    const form = useForm({ hobbies: ['阅读'] }, fields);
    const { wrapper } = mountProForm({ form });
    await flushPromises();

    await wrapper.find('.pro-field-display').trigger('click');
    await settle();

    await wrapper.findAll('.am-checkbox-input')[1].setValue(true);
    await settle();
    expect(form.getFormData('hobbies')).toEqual(['阅读']);

    await wrapper.find('.pro-field-popup-cancel').trigger('click');
    await settle();

    expect(form.getFormData('hobbies')).toEqual(['阅读']);
    expect(triggerInput(wrapper).value).toBe('阅读');
    expect(wrapper.find('.pro-field-popup-header').exists()).toBe(false);
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-63 [判别]: 确认写回并触发 change 校验
  // ----------------------------------------------------
  it('AMP-63 [判别]: 弹层内改动在确认后写回 formData，并触发 change 校验', async () => {
    const fields = [
      createHobbyField({
        rules: [{ type: 'array', required: true, message: '请选择爱好' }],
        displayFormatter: (val: any) =>
          Array.isArray(val) ? val.join('、') : '',
      }),
    ];
    const form = useForm({ hobbies: [] as string[] }, fields);
    const { wrapper } = mountProForm({ form });
    await flushPromises();

    await wrapper.find('form').trigger('submit');
    await settle();
    expect(wrapper.find('.am-form-item-explain-error').exists()).toBe(true);

    await wrapper.find('.pro-field-display').trigger('click');
    await settle();
    await wrapper.findAll('.am-checkbox-input')[0].setValue(true);
    await wrapper.findAll('.am-checkbox-input')[2].setValue(true);
    await settle();
    await wrapper.find('.pro-field-popup-confirm').trigger('click');
    await settle();

    expect(form.getFormData('hobbies')).toEqual(['阅读', '音乐']);
    expect(wrapper.find('.am-form-item-explain-error').exists()).toBe(false);
    expect(triggerInput(wrapper).value).toBe('阅读、音乐');
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-64 [判别]: 草稿快照隔离
  // ----------------------------------------------------
  it('AMP-64 [判别]: 打开弹层后外部写入字段值不改变草稿，确认时以草稿为准', async () => {
    const fields = [
      createHobbyField({
        displayFormatter: (val: any) =>
          Array.isArray(val) ? val.join('、') : '',
      }),
    ];
    const form = useForm({ hobbies: ['阅读'] }, fields);
    const { wrapper } = mountProForm({ form });
    await flushPromises();

    await wrapper.find('.pro-field-display').trigger('click');
    await settle();

    form.setFormData('hobbies', ['运动']);
    await settle();

    await wrapper.find('.pro-field-popup-cancel').trigger('click');
    await settle();
    expect(form.getFormData('hobbies')).toEqual(['运动']);

    await wrapper.find('.pro-field-display').trigger('click');
    await settle();
    await wrapper.findAll('.am-checkbox-input')[2].setValue(true);
    await wrapper.find('.pro-field-popup-confirm').trigger('click');
    await settle();
    expect(form.getFormData('hobbies')).toEqual(['运动', '音乐']);
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-65 [判别]: 禁用字段不可打开
  // ----------------------------------------------------
  it('AMP-65 [判别]: 禁用字段点击触发行不打开弹层', async () => {
    const form = useForm({ hobbies: ['阅读'] }, [
      createHobbyField({ disabled: true }),
    ]);
    const { wrapper } = mountProForm({ form });
    await flushPromises();

    expect(triggerInput(wrapper).disabled).toBe(true);
    await wrapper.find('.pro-field-display').trigger('click');
    await settle();
    expect(wrapper.find('.pro-field-popup-header').exists()).toBe(false);
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-66 [判别]: 清空按钮
  // ----------------------------------------------------
  it('AMP-66 [判别]: allowClear 时触发行展示清空按钮，点击后数组字段置空数组', async () => {
    const form = useForm({ hobbies: ['阅读'] }, [
      createHobbyField({ allowClear: true } as Partial<Field>),
    ]);
    const { wrapper } = mountProForm({ form });
    await flushPromises();

    const clear = wrapper.find('.pro-field-display-clear');
    expect(clear.exists()).toBe(true);
    expect(clear.element.tagName).toBe('BUTTON');
    expect(clear.attributes('type')).toBe('button');
    expect(clear.attributes('aria-label')).toBeTruthy();
    expect(clear.find('.pro-field-clear-icon').exists()).toBe(true);
    await clear.trigger('click');
    await settle();

    expect(form.getFormData('hobbies')).toEqual([]);
    expect(wrapper.find('.pro-field-popup-header').exists()).toBe(false);
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-67 [判别]: 标题与操作栏文案
  // ----------------------------------------------------
  it('AMP-67 [判别]: 弹层标题缺省取字段 label，header 内容可覆盖', async () => {
    const fields = [
      createHobbyField({
        popup: {
          ...popupFalse,
          confirmText: '保存',
          cancelText: '关闭',
        },
      }),
    ];
    const form = useForm({ hobbies: [] as string[] }, fields);
    const { wrapper } = mountProForm({ form });
    await flushPromises();

    await wrapper.find('.pro-field-display').trigger('click');
    await settle();

    expect(wrapper.find('.pro-field-popup-title').text()).toBe('爱好');
    expect(wrapper.find('.pro-field-popup-confirm').text()).toBe('保存');
    expect(wrapper.find('.pro-field-popup-cancel').text()).toBe('关闭');
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-68 [判别]: 弹层默认属性 Provider
  // ----------------------------------------------------
  it('AMP-68 [判别]: componentVars 的 pro-field-popup 默认属性生效，字段配置优先', async () => {
    const fields = [
      createHobbyField(),
      createHobbyField({
        path: 'hobbies2',
        label: '第二组',
        popup: { ...popupFalse, confirmText: '字段级' },
      }),
    ];
    const form = useForm({ hobbies: [], hobbies2: [] }, fields);
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              ProComponentProvider as any,
              {
                componentVars: {
                  'pro-field-popup': { confirmText: '全局完成' },
                },
              },
              {
                default: () => h(ProForm as any, { form }),
              }
            );
        },
      }),
      { global: { stubs: { transition: false } } }
    );
    await flushPromises();

    await wrapper.findAll('.pro-field-display')[0].trigger('click');
    await settle();
    expect(wrapper.find('.pro-field-popup-confirm').text()).toBe('全局完成');
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-69 [判别]: 行尾箭头联动
  // ----------------------------------------------------
  it('AMP-69 [判别]: 弹层字段默认渲染行尾箭头，显式 arrow=false 时不渲染', async () => {
    const fields = [
      createHobbyField(),
      createHobbyField({
        path: 'hobbies2',
        label: '第二组',
        arrow: false,
      }),
    ];
    const form = useForm({ hobbies: [], hobbies2: [] }, fields);
    const { wrapper } = mountProForm({ form });
    await flushPromises();

    const arrows = wrapper.findAll('.am-form-item-arrow');
    expect(arrows).toHaveLength(1);
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-70 [判别]: 嵌套路径与 valueFormatter
  // ----------------------------------------------------
  it('AMP-70 [判别]: 嵌套路径上启用弹层，确认值经 valueFormatter.set 后写入 formData', async () => {
    const fields: Field[] = [
      {
        path: 'user.hobbies',
        label: '爱好',
        component: 'checkbox-group',
        options: ['阅读', '运动'],
        popup: { ...popupFalse },
        valueFormatter: {
          get: (val: any) => (Array.isArray(val) ? [...val] : []),
          set: (val: any) => (Array.isArray(val) ? val : []),
        },
        displayFormatter: (val: any) =>
          Array.isArray(val) ? val.join('、') : '',
      },
    ];
    const form = useForm({ user: { hobbies: [] as string[] } }, fields);
    const { wrapper } = mountProForm({ form });
    await flushPromises();

    await wrapper.find('.pro-field-display').trigger('click');
    await settle();
    await wrapper.findAll('.am-checkbox-input')[1].setValue(true);
    await wrapper.find('.pro-field-popup-confirm').trigger('click');
    await settle();

    expect(form.getFormData('user.hobbies')).toEqual(['运动']);
    expect(triggerInput(wrapper).value).toBe('运动');
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-71 [判别]: 打开弹层写入不误触提交
  // ----------------------------------------------------
  it('AMP-71 [判别]: 弹层内改动不写入 formData，打开/取消时字段值不变', async () => {
    const spy = vi.fn();
    const form = useForm({ hobbies: ['阅读'] }, [createHobbyField()]);
    const { wrapper } = mountProForm({
      form,
      props: { onValuesChange: spy },
    });
    await flushPromises();

    await wrapper.find('.pro-field-display').trigger('click');
    await settle();
    await wrapper.findAll('.am-checkbox-input')[0].setValue(true);
    await wrapper.findAll('.am-checkbox-input')[1].setValue(true);
    await settle();
    expect(form.getFormData('hobbies')).toEqual(['阅读']);

    await wrapper.find('.pro-field-popup-cancel').trigger('click');
    await settle();
    expect(form.getFormData('hobbies')).toEqual(['阅读']);
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-72 [判别]: 非弹层字段不受影响
  // ----------------------------------------------------
  it('AMP-72 [判别]: 未配置 popup 的字段仍渲染真实控件，不产生触发行与弹层', async () => {
    const form = useForm({ name: '张三' }, [
      { path: 'name', label: '姓名', component: 'input' },
    ]);
    const { wrapper } = mountProForm({ form });
    await flushPromises();

    expect(wrapper.find('.pro-field-display').exists()).toBe(false);
    expect(wrapper.find('.pro-field-popup-header').exists()).toBe(false);
    expect((wrapper.find('input').element as HTMLInputElement).value).toBe(
      '张三'
    );
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-74 [判别]: 共享单例外壳
  // ----------------------------------------------------
  it('AMP-74 [判别]: 多个弹层字段共用同一个弹层外壳，同一时刻只渲染一个', async () => {
    const fields: Field[] = [
      createHobbyField({ path: 'a', label: 'A' }),
      createHobbyField({ path: 'b', label: 'B' }),
      createHobbyField({ path: 'c', label: 'C' }),
    ];
    const form = useForm({ a: [], b: [], c: [] }, fields);
    const { wrapper } = mountProForm({ form });
    await flushPromises();

    // 弹层外壳在表单内只有一个实例（关闭态不渲染内容）
    expect(wrapper.findAllComponents({ name: 'AmDrawer' })).toHaveLength(1);

    await wrapper.findAll('.pro-field-display')[1].trigger('click');
    await settle();
    expect(wrapper.find('.pro-field-popup-title').text()).toBe('B');
    expect(wrapper.findAll('.am-checkbox-group')).toHaveLength(1);

    await wrapper.find('.pro-field-popup-cancel').trigger('click');
    await settle();
    await wrapper.findAll('.pro-field-display')[2].trigger('click');
    await settle();
    expect(wrapper.find('.pro-field-popup-title').text()).toBe('C');
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-75 [判别]: 同 path 字段实例隔离
  // ----------------------------------------------------
  it('AMP-75 [判别]: 同一 path 的两个字段只渲染打开方的控件，互不串值', async () => {
    const fields: Field[] = [
      createHobbyField({
        label: '第一组',
        displayFormatter: (val: any) =>
          Array.isArray(val) ? val.join('、') : '',
      }),
      createHobbyField({ label: '第二组' }),
    ];
    const form = useForm({ hobbies: ['阅读'] }, fields);
    const { wrapper } = mountProForm({ form });
    await flushPromises();

    await wrapper.findAll('.pro-field-display')[1].trigger('click');
    await settle();
    expect(wrapper.findAll('.pro-field-popup-header')).toHaveLength(1);
    expect(wrapper.find('.pro-field-popup-title').text()).toBe('第二组');
    // 仅打开方注入内容：内容区只有一个复选框组
    expect(wrapper.findAll('.am-checkbox-group')).toHaveLength(1);

    await wrapper.findAll('.am-checkbox-input')[1].setValue(true);
    await wrapper.find('.pro-field-popup-confirm').trigger('click');
    await settle();
    expect(form.getFormData('hobbies')).toEqual(['阅读', '运动']);
    expect(triggerInput(wrapper).value).toBe('阅读、运动');
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-76 [判别]: form.formPopup 命令式 API
  // ----------------------------------------------------
  it('AMP-76 [判别]: form.formPopup 可命令式打开、确认写回与取消关闭', async () => {
    const form = useForm({ hobbies: ['阅读'] }, [
      createHobbyField({
        displayFormatter: (val: any) =>
          Array.isArray(val) ? val.join('、') : '',
      }),
    ]);
    const { wrapper } = mountProForm({ form });
    await flushPromises();

    const committed: any[] = [];
    asInternal(form.formPopup)._openField({
      path: 'hobbies',
      value: ['运动'],
      config: { getContainer: false, title: '手动打开' },
      fieldId: 'manual',
      onConfirm: value => {
        committed.push(value);
        form.setFormData('hobbies', value);
      },
    });
    await settle();

    expect(form.formPopup.visible.value).toBe(true);
    expect(wrapper.find('.pro-field-popup-title').text()).toBe('手动打开');
    expect(wrapper.find('.pro-field-popup-cancel').exists()).toBe(true);

    form.formPopup.confirm();
    await settle();
    expect(committed).toEqual([['运动']]);
    expect(form.formPopup.visible.value).toBe(false);
    expect(form.getFormData('hobbies')).toEqual(['运动']);

    asInternal(form.formPopup)._openField({
      path: 'hobbies',
      value: [],
      config: { getContainer: false },
      fieldId: 'manual',
      onConfirm: () => {},
    });
    await settle();
    form.formPopup.cancel();
    await settle();
    expect(form.formPopup.visible.value).toBe(false);
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-77 [判别]: 字段卸载静默关闭
  // ----------------------------------------------------
  it('AMP-77 [判别]: 打开弹层的字段被移除后弹层静默关闭', async () => {
    const form = useForm({ hobbies: [] as string[] }, [
      createHobbyField({ path: 'hobbies' }),
      createHobbyField({ path: 'others' }),
    ]);
    const { wrapper } = mountProForm({ form });
    await flushPromises();

    await wrapper.findAll('.pro-field-display')[0].trigger('click');
    await settle();
    expect(form.formPopup.visible.value).toBe(true);

    form.deleteField('hobbies');
    await settle();
    expect(form.formPopup.visible.value).toBe(false);
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-78 [判别]: header 自定义内容与 footer
  it('AMP-78 [判别]: header 自定义内容与 footer 渲染', async () => {
    const fields: Field[] = [
      createHobbyField({
        popup: {
          ...popupFalse,
          title: '自定义标题',
          confirmText: '完成',
          cancelText: '返回',
          footer: () => h('div', { class: 'popup-footer' }, '底部说明'),
        },
      }),
    ];
    const form = useForm({ hobbies: [] as string[] }, fields);
    const { wrapper } = mountProForm({ form });
    await flushPromises();

    await wrapper.find('.pro-field-display').trigger('click');
    await settle();
    expect(wrapper.find('.pro-field-popup-header').exists()).toBe(true);
    expect(wrapper.find('.pro-field-popup-title').text()).toBe('自定义标题');
    expect(wrapper.find('.pro-field-popup-confirm').text()).toBe('完成');
    expect(wrapper.find('.pro-field-popup-cancel').text()).toBe('返回');
    expect(wrapper.find('.popup-footer').exists()).toBe(true);
    wrapper.unmount();
  });

  // AMP-79 [判别]: 切换 form 实例关闭旧弹层
  // ----------------------------------------------------
  it('AMP-79 [判别]: 运行期替换 :form 时旧实例的弹层被关闭', async () => {
    const form1 = useForm({ a: [] as string[] }, [
      createHobbyField({ path: 'a', label: 'A' }),
    ]);
    const form2 = useForm({ a: [] as string[] }, [
      createHobbyField({ path: 'a', label: 'A' }),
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

    await host.find('.pro-field-display').trigger('click');
    await settle();
    expect(form1.formPopup.visible.value).toBe(true);

    currentForm.value = form2;
    await nextTick();
    await settle();
    expect(form1.formPopup.visible.value).toBe(false);
    host.unmount();
  });

  // ----------------------------------------------------
  // AMP-80 [判别]: 关闭触发 blur 校验
  // ----------------------------------------------------
  it('AMP-80 [判别]: 取消不校验，确认后按 change 规则触发校验', async () => {
    const fields: Field[] = [
      createHobbyField({
        validateTrigger: 'blur',
        rules: [{ type: 'array', required: true, message: '请选择爱好' }],
      }),
    ];
    const form = useForm({ hobbies: [] as string[] }, fields);
    const { wrapper } = mountProForm({ form });
    await flushPromises();

    await wrapper.find('.pro-field-display').trigger('click');
    await settle();
    await wrapper.find('.pro-field-popup-cancel').trigger('click');
    await settle();
    expect(wrapper.find('.am-form-item-explain-error').exists()).toBe(false);

    await wrapper.find('.pro-field-display').trigger('click');
    await settle();
    await wrapper.find('.pro-field-popup-confirm').trigger('click');
    await settle();
    expect(wrapper.find('.am-form-item-explain-error').text()).toBe(
      '请选择爱好'
    );
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-84 [判别]: 值从空到有后清空按钮出现
  // ----------------------------------------------------
  it('AMP-84 [判别]: 初始为空时无清空按钮，确认写入后出现，清空后再次消失', async () => {
    const form = useForm({ hobbies: [] as string[] }, [
      createHobbyField({
        allowClear: true,
        displayFormatter: (vals: any) =>
          Array.isArray(vals) ? vals.join('、') : '',
      }),
    ]);
    const { wrapper } = mountProForm({ form });
    await flushPromises();
    expect(wrapper.find('.pro-field-display-clear').exists()).toBe(false);

    await wrapper.find('.pro-field-display').trigger('click');
    await settle();
    await wrapper.findAll('.am-checkbox-input')[0].setValue(true);
    await settle();
    await wrapper.find('.pro-field-popup-confirm').trigger('click');
    await settle();
    expect(wrapper.find('.pro-field-display-clear').exists()).toBe(true);

    await wrapper.find('.pro-field-display-clear').trigger('click');
    await settle();
    expect(form.getFormData('hobbies')).toEqual([]);
    expect(wrapper.find('.pro-field-display-clear').exists()).toBe(false);
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-102 [判别]: disabled 字段不渲染清空按钮
  // ----------------------------------------------------
  it('AMP-102 [判别]: disabled 字段不渲染清空按钮', async () => {
    const form = useForm({ hobbies: ['阅读'] }, [
      createHobbyField({ allowClear: true, disabled: true } as Partial<Field>),
    ]);
    const { wrapper } = mountProForm({ form });
    await flushPromises();
    expect(wrapper.find('.pro-field-display-clear').exists()).toBe(false);
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-86 [判别]: 自定义展示区（组件）
  // ----------------------------------------------------
  it('AMP-86 [判别]: displayRender 组件收到上下文并渲染自定义内容，点击仍打开弹层', async () => {
    const Chips = defineComponent({
      name: 'ChipsProbe',
      props: {
        value: { type: Array, default: () => [] },
        text: { type: String, default: '' },
        hasValue: { type: Boolean, default: false },
      },
      setup(chipProps) {
        return () =>
          h(
            'div',
            { class: 'chips' },
            (chipProps.value as string[]).map(v =>
              h('span', { class: 'chip' }, v)
            )
          );
      },
    });
    const fields: Field[] = [
      createHobbyField({
        popup: { ...popupFalse },
        allowClear: true,
        displayRender: Chips,
      } as Partial<Field>),
    ];
    const form = useForm({ hobbies: ['阅读', '运动'] }, fields);
    const { wrapper } = mountProForm({ form });
    await settle();

    expect(wrapper.findAll('.chip').map(el => el.text())).toEqual([
      '阅读',
      '运动',
    ]);
    expect(wrapper.find('.pro-field-display-clear').exists()).toBe(true);

    // 自定义展示区为 button，点击冒泡到 FormItem 打开弹层
    await wrapper.find('.am-form-item').trigger('click');
    await settle();
    expect(form.formPopup.visible.value).toBe(true);
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-87 [判别]: 自定义展示区（函数）+ ctx.clear
  // ----------------------------------------------------
  it('AMP-87 [判别]: displayRender 函数式渲染可调用 ctx.clear 清空且不打开弹层', async () => {
    const fields: Field[] = [
      createHobbyField({
        popup: { ...popupFalse },
        allowClear: true,
        displayRender: (ctx: any) =>
          h(
            'span',
            {
              class: 'fn-render',
              onClick: (event: Event) => {
                event.stopPropagation();
                ctx.clear();
              },
            },
            ctx.text || '空值'
          ),
      } as Partial<Field>),
    ];
    const form = useForm({ hobbies: ['阅读'] }, fields);
    const { wrapper } = mountProForm({ form });
    await settle();

    expect(wrapper.find('.fn-render').text()).toBe('["阅读"]');
    await wrapper.find('.fn-render').trigger('click');
    await settle();
    expect(form.getFormData('hobbies')).toEqual([]);
    expect(form.formPopup.visible.value).toBe(false);
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-88 [判别]: 自定义展示区清空按 hasValue 判定
  // ----------------------------------------------------
  it('AMP-88 [判别]: 自定义展示区在文本为空但值非空时仍展示清空按钮', async () => {
    const fields: Field[] = [
      createHobbyField({
        popup: { ...popupFalse },
        allowClear: true,
        displayFormatter: () => '',
        displayRender: (ctx: any) =>
          h('span', { class: 'empty-text' }, `len:${ctx.value?.length ?? 0}`),
      } as Partial<Field>),
    ];
    const form = useForm({ hobbies: ['阅读'] }, fields);
    const { wrapper } = mountProForm({ form });
    await settle();

    expect(wrapper.find('.empty-text').text()).toBe('len:1');
    expect(wrapper.find('.pro-field-display-clear').exists()).toBe(true);
    await wrapper.find('.pro-field-display-clear').trigger('click');
    await settle();
    expect(form.getFormData('hobbies')).toEqual([]);
    expect(wrapper.find('.pro-field-display-clear').exists()).toBe(false);
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-92 [判别]: dispose 静默清理
  // ----------------------------------------------------
  it('AMP-92 [判别]: dispose 与取消均不触发校验', async () => {
    const fields: Field[] = [
      createHobbyField({
        validateTrigger: 'blur',
        rules: [{ type: 'array', required: true, message: '请选择爱好' }],
      }),
    ];
    const form = useForm({ hobbies: [] as string[] }, fields);
    const { wrapper } = mountProForm({ form });
    await flushPromises();

    await wrapper.find('.pro-field-display').trigger('click');
    await settle();
    form.formPopup.dispose();
    await settle();
    expect(form.formPopup.visible.value).toBe(false);
    expect(wrapper.find('.am-form-item-explain-error').exists()).toBe(false);

    await wrapper.find('.pro-field-display').trigger('click');
    await settle();
    await wrapper.find('.pro-field-popup-cancel').trigger('click');
    await settle();
    expect(wrapper.find('.am-form-item-explain-error').exists()).toBe(false);
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-90 [判别]: 草稿期间不触发校验
  // ----------------------------------------------------
  it('AMP-90 [判别]: 弹层内选择过程中不按已提交值触发必填校验，确认后正常写回', async () => {
    const fields: Field[] = [
      createHobbyField({
        rules: [{ type: 'array', required: true, message: '请选择爱好' }],
      }),
    ];
    const form = useForm({ hobbies: [] as string[] }, fields);
    const { wrapper } = mountProForm({ form });
    await flushPromises();

    await wrapper.find('.pro-field-display').trigger('click');
    await settle();
    await wrapper.findAll('.am-checkbox-input')[0].setValue(true);
    await settle();
    // 判别点：草稿阶段尚未写回 formData，不应出现必填错误
    expect(form.getFormData('hobbies')).toEqual([]);
    expect(wrapper.find('.am-form-item-explain-error').exists()).toBe(false);

    await wrapper.find('.pro-field-popup-confirm').trigger('click');
    await settle();
    expect(form.getFormData('hobbies')).toEqual(['阅读']);
    expect(wrapper.find('.am-form-item-explain-error').exists()).toBe(false);
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-91 [判别]: 展示区 Input 不触发校验
  // ----------------------------------------------------
  it('AMP-91 [判别]: displayRender 内渲染的 Input 聚焦/失焦不触发 FormItem 校验', async () => {
    const fields: Field[] = [
      createHobbyField({
        rules: [{ type: 'array', required: true, message: '请选择爱好' }],
        displayRender: (ctx: any) =>
          h(Input, {
            placeholder: '请选择',
            value: ctx.text,
            readonly: true,
          }),
      } as Partial<Field>),
    ];
    const form = useForm({ hobbies: [] as string[] }, fields);
    const { wrapper } = mountProForm({ form });
    await flushPromises();

    const input = wrapper.find('.pro-field-display-button input');
    expect(input.exists()).toBe(true);
    await input.trigger('focus');
    await input.trigger('blur');
    await settle();
    expect(wrapper.find('.am-form-item-explain-error').exists()).toBe(false);

    // 选择后同样不出现错误，确认后写回
    await wrapper.find('.pro-field-display-button').trigger('click');
    await settle();
    await wrapper.findAll('.am-checkbox-input')[0].setValue(true);
    await settle();
    expect(wrapper.find('.am-form-item-explain-error').exists()).toBe(false);
    await wrapper.find('.pro-field-popup-confirm').trigger('click');
    await settle();
    expect(form.getFormData('hobbies')).toEqual(['阅读']);
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-89 [判别]: 自定义展示区禁用
  // ----------------------------------------------------
  it('AMP-89 [判别]: 禁用字段的自定义展示区按钮禁用且整行点击不打开', async () => {
    const fields: Field[] = [
      createHobbyField({
        popup: { ...popupFalse },
        disabled: true,
        displayRender: () => h('span', { class: 'disabled-render' }, '禁用'),
      } as Partial<Field>),
    ];
    const form = useForm({ hobbies: ['阅读'] }, fields);
    const { wrapper } = mountProForm({ form });
    await settle();

    const button = wrapper.find('.pro-field-display-button');
    expect((button.element as HTMLButtonElement).disabled).toBe(true);
    await wrapper.find('.am-form-item').trigger('click');
    await settle();
    expect(form.formPopup.visible.value).toBe(false);
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-85 [判别]: clickable=false 仅触发行可点
  // ----------------------------------------------------
  it('AMP-85 [判别]: 字段显式 clickable=false 时整行点击不打开，点击触发行仍可打开', async () => {
    const fields: Field[] = [createHobbyField({ clickable: false })];
    const form = useForm({ hobbies: ['阅读'] }, fields);
    const { wrapper } = mountProForm({ form });
    await flushPromises();

    expect(wrapper.find('.am-form-item').classes()).not.toContain(
      'am-form-item-clickable'
    );

    await wrapper.find('.am-form-item').trigger('click');
    await settle();
    expect(form.formPopup.visible.value).toBe(false);

    await wrapper.find('.pro-field-display').trigger('click');
    await settle();
    expect(form.formPopup.visible.value).toBe(true);
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-81 [判别]: 整行可点
  // ----------------------------------------------------
  it('AMP-81 [判别]: 弹层字段默认整行可点，点击单元格空白区域同样打开弹层', async () => {
    const fields: Field[] = [createHobbyField({ label: '爱好' })];
    const form = useForm({ hobbies: ['阅读'] }, fields);
    const { wrapper } = mountProForm({ form });
    await flushPromises();

    // 默认带 clickable class（宿主指针与按下反馈）
    expect(wrapper.find('.am-form-item').classes()).toContain(
      'am-form-item-clickable'
    );

    // 点击根节点（非输入框区域）也能打开
    await wrapper.find('.am-form-item').trigger('click');
    await settle();
    expect(form.formPopup.visible.value).toBe(true);
    expect(wrapper.find('.pro-field-popup-title').text()).toBe('爱好');

    // 点击标签同样打开（重新打开前先关闭）
    await wrapper.find('.pro-field-popup-cancel').trigger('click');
    await settle();
    await wrapper.find('.am-form-item-label label').trigger('click');
    await settle();
    expect(form.formPopup.visible.value).toBe(true);
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-82 [判别]: 禁用不可点
  // ----------------------------------------------------
  it('AMP-82 [判别]: 禁用字段整行点击不打开弹层', async () => {
    const fields: Field[] = [createHobbyField({ disabled: true })];
    const form = useForm({ hobbies: ['阅读'] }, fields);
    const { wrapper } = mountProForm({ form });
    await flushPromises();

    await wrapper.find('.am-form-item').trigger('click');
    await settle();
    expect(form.formPopup.visible.value).toBe(false);
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-83 [判别]: 清空不误开
  // ----------------------------------------------------
  it('AMP-83 [判别]: 点击清空按钮不打开弹层', async () => {
    const fields: Field[] = [
      createHobbyField({ allowClear: true, label: '爱好' }),
    ];
    const form = useForm({ hobbies: ['阅读'] }, fields);
    const { wrapper } = mountProForm({ form });
    await flushPromises();

    await wrapper.find('.pro-field-display-clear').trigger('click');
    await settle();
    expect(form.formPopup.visible.value).toBe(false);
    expect(form.getFormData('hobbies')).toEqual([]);
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-73 [判别]: nextTick 后弹层内容卸载
  // ----------------------------------------------------
  it('AMP-73 [判别]: 关闭后弹层内容卸载，再次打开重新挂载并回显字段值', async () => {
    const form = useForm({ hobbies: ['阅读'] }, [
      createHobbyField({
        displayFormatter: (val: any) =>
          Array.isArray(val) ? val.join('、') : '',
      }),
    ]);
    const { wrapper } = mountProForm({ form });
    await flushPromises();

    await wrapper.find('.pro-field-display').trigger('click');
    await settle();
    form.setFormData('hobbies', []);
    await settle();
    await wrapper.find('.pro-field-popup-confirm').trigger('click');
    await settle();
    expect(wrapper.find('.am-checkbox-group').exists()).toBe(false);

    await wrapper.find('.pro-field-display').trigger('click');
    await nextTick();
    await settle();
    expect(wrapper.find('.am-checkbox-group').exists()).toBe(true);
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-95 [判别]: 弹窗外壳默认值可被 Provider 覆盖
  // ----------------------------------------------------
  it('AMP-95 [判别]: pro-field-popup 默认外壳参数生效，Provider 可覆盖', async () => {
    const { wrapper } = mountProForm({
      initialData: { hobbies: ['阅读'] },
      fields: [createHobbyField({ allowClear: true })],
    });
    await flushPromises();
    await wrapper.find('.pro-field-display').trigger('click');
    await settle();

    let drawer = wrapper.findComponent({ name: 'AmDrawer' });
    expect(drawer.props('placement')).toBe('bottom');
    expect(drawer.props('round')).toBe(true);
    expect(drawer.props('safeArea')).toBe(true);
    expect(drawer.props('destroyOnHidden')).toBe(true);
    wrapper.unmount();

    const form = useForm({ hobbies: ['阅读'] }, [
      createHobbyField({ allowClear: true }),
    ]);
    const wrapper2 = mount(
      defineComponent({
        setup: () => () =>
          h(
            ProComponentProvider,
            {
              componentVars: {
                'pro-field-popup': { placement: 'top', round: false },
              },
            },
            { default: () => h(ProForm as any, { form }) }
          ),
      })
    );
    await flushPromises();
    await wrapper2.find('.pro-field-display').trigger('click');
    await settle();
    drawer = wrapper2.findComponent({ name: 'AmDrawer' });
    expect(drawer.props('placement')).toBe('top');
    expect(drawer.props('round')).toBe(false);
    wrapper2.unmount();
  });

  // ----------------------------------------------------
  // AMP-96 [判别]: confirm 先提交后清状态
  // ----------------------------------------------------
  it('AMP-96 [判别]: confirm 在提交回调执行时弹层状态尚未清空', () => {
    const form = useForm({ value: 'old' }, [
      { path: 'value', label: '值', component: 'input' },
    ] as any);
    const commits: Array<{ draft: any; visible: boolean }> = [];
    form.formPopup.open({
      path: 'value',
      value: 'draft',
      onConfirm: draft => {
        commits.push({ draft, visible: form.formPopup.visible.value });
      },
    });
    form.formPopup.confirm();

    expect(commits).toEqual([{ draft: 'draft', visible: true }]);
    expect(form.formPopup.visible.value).toBe(false);
  });

  // ----------------------------------------------------
  // AMP-97 [判别]: Provider 语义键不会泄漏为宿主 Drawer DOM 属性
  // ----------------------------------------------------
  it('AMP-97 [判别]: Provider 语义键不落到 Drawer 根节点', async () => {
    const form = useForm({ hobbies: [] }, [createHobbyField()]);
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(
            ProComponentProvider as any,
            {
              componentVars: {
                'pro-field-popup': { confirmText: '全局完成' },
              },
            },
            { default: () => h(ProForm as any, { form }) }
          ),
      }),
      { global: { stubs: { transition: false } } }
    );
    await flushPromises();
    await wrapper.find('.pro-field-display').trigger('click');
    await settle();

    const drawer = wrapper.find('.am-drawer');
    expect(drawer.exists()).toBe(true);
    expect(drawer.attributes()).not.toHaveProperty('header');
    expect(wrapper.find('.pro-field-popup-confirm').text()).toBe('全局完成');
    expect(wrapper.find('.pro-field-popup-cancel').exists()).toBe(true);
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-98 [判别]: 弹层文案可通过 Provider locale 覆盖
  // ----------------------------------------------------
  it('AMP-98 [判别]: Provider locale 覆盖弹层确认/取消文案', async () => {
    const form = useForm({ hobbies: [] }, [createHobbyField()]);
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(
            ProComponentProvider as any,
            {
              locale: {
                'field.popup.confirm': '好的',
                'field.popup.cancel': '返回',
              },
            },
            { default: () => h(ProForm as any, { form }) }
          ),
      }),
      { global: { stubs: { transition: false } } }
    );
    await flushPromises();
    await wrapper.find('.pro-field-display').trigger('click');
    await settle();

    expect(wrapper.find('.pro-field-popup-confirm').text()).toBe('好的');
    expect(wrapper.find('.pro-field-popup-cancel').text()).toBe('返回');
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-100 [判别]: 默认展示输入支持 Enter/Space 打开弹层
  // ----------------------------------------------------
  it('AMP-100 [判别]: 默认展示输入支持键盘打开弹层', async () => {
    const form = useForm({ hobbies: [] }, [createHobbyField()]);
    const { wrapper } = mountProForm({ form });
    await flushPromises();

    const input = wrapper.find('.pro-field-display input');
    await input.trigger('keydown', { key: 'Enter' });
    await flushPromises();
    expect(wrapper.find('.pro-field-popup-header').exists()).toBe(true);
    await wrapper.find('.pro-field-popup-cancel').trigger('click');

    const inputAgain = wrapper.find('.pro-field-display input');
    await inputAgain.trigger('keydown', { key: ' ' });
    await flushPromises();
    expect(wrapper.find('.pro-field-popup-header').exists()).toBe(true);
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-103 [判别]: 弹层具备可访问名称与 modal 语义
  // ----------------------------------------------------
  it('AMP-103 [判别]: Drawer 通过标题 id 提供可访问名称', async () => {
    const form = useForm({ hobbies: [] }, [createHobbyField()]);
    const { wrapper } = mountProForm({ form });
    await flushPromises();
    await wrapper.find('.pro-field-display').trigger('click');
    await flushPromises();

    const title = wrapper.find('.pro-field-popup-title');
    const titleId = title.attributes('id');
    expect(titleId).toBeTruthy();
    const dialog = wrapper.find('[role="dialog"]');
    expect(dialog.attributes('aria-labelledby')).toBe(titleId);
    expect(dialog.attributes('aria-modal')).toBe('true');
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-104 [判别]: 关闭期间保留内容，宿主 closed 后进入 idle
  // ----------------------------------------------------
  it('AMP-104 [判别]: phase 关闭期间保留内容，宿主 closed 后清理', async () => {
    const form = useForm({ hobbies: [] }, [createHobbyField()]);
    const { wrapper } = mountProForm({ form });
    await flushPromises();
    await wrapper.find('.pro-field-display').trigger('click');
    await settle();
    form.formPopup.cancel();
    await flushPromises();

    expect(asInternal(form.formPopup)._phase.value).toBe('closing');
    expect(asInternal(form.formPopup)._popupFieldPath.value).toBe('hobbies');

    wrapper.findComponent({ name: 'FieldPopup' }).vm.$emit('closed');
    await flushPromises();
    expect(asInternal(form.formPopup)._phase.value).toBe('idle');
    expect(asInternal(form.formPopup)._popupFieldPath.value).toBeUndefined();
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-105 [判别]: 空集合回退占位符
  // ----------------------------------------------------
  it('AMP-105 [判别]: 空集合显示 placeholder 而非 []', async () => {
    const form = useForm({ hobbies: [] as string[] }, [
      createHobbyField({ placeholder: '请选择爱好' }),
    ]);
    const { wrapper } = mountProForm({ form });
    await flushPromises();
    const input = wrapper.find('.pro-field-display input');
    expect((input.element as HTMLInputElement).value).toBe('');
    expect(input.attributes('placeholder')).toBe('请选择爱好');
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-106 [判别]: picker 默认展示 columns 文案
  // ----------------------------------------------------
  it('AMP-106 [判别]: picker 默认展示 columns 文案', async () => {
    const form = useForm({ city: ['b'] }, [
      {
        path: 'city',
        label: '城市',
        component: 'picker',
        popup: { getContainer: false },
        columns: [
          [
            { label: '选项 A', value: 'a' },
            { label: '选项 B', value: 'b' },
          ],
        ],
      } as Field,
    ]);
    const { wrapper } = mountProForm({ form });
    await flushPromises();
    const input = wrapper.find('.pro-field-display input');
    expect((input.element as HTMLInputElement).value).toBe('选项 B');
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-107 [判别]: Provider 可覆盖默认 displayFormatter
  // ----------------------------------------------------
  it('AMP-107 [判别]: Provider 覆盖默认 displayFormatter', async () => {
    const form = useForm({ city: ['b'] }, [
      {
        path: 'city',
        label: '城市',
        component: 'picker',
        popup: { getContainer: false },
        columns: [
          [
            { label: '选项 A', value: 'a' },
            { label: '选项 B', value: 'b' },
          ],
        ],
      } as Field,
    ]);
    const wrapper = mount(ProComponentProvider, {
      props: {
        componentVars: {
          picker: { displayFormatter: () => '自定义展示' },
        },
      },
      slots: { default: () => h(ProForm as any, { form }) },
      global: { stubs: { transition: false } },
    });
    await flushPromises();
    expect(wrapper.find('.pro-field-display input').element).toHaveProperty(
      'value',
      '自定义展示'
    );
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-109 [判别]: 手动 open 不传 fieldId 仍渲染唯一 path 内容
  // ----------------------------------------------------
  it('AMP-109 [判别]: 手动 open 唯一 path 不传 fieldId 也渲染内容', async () => {
    const form = useForm({ hobbies: [] }, [createHobbyField()]);
    const { wrapper } = mountProForm({ form });
    await flushPromises();
    form.formPopup.open({ path: 'hobbies', value: [] });
    await flushPromises();
    expect(wrapper.findComponent({ name: 'AmCheckboxGroup' }).exists()).toBe(
      true
    );
    form.formPopup.dispose();
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-110 [判别]: 弹层关闭 getComponentRef 返回 undefined
  // ----------------------------------------------------
  it('AMP-110 [判别]: 弹层关闭后 getComponentRef 返回 undefined', async () => {
    const form = useForm({ hobbies: [] }, [createHobbyField()]);
    const { wrapper } = mountProForm({ form });
    await flushPromises();
    await wrapper.find('.pro-field-display').trigger('click');
    await settle();
    const field = form.fields.value[0] as any;
    expect(field.getComponentRef()).toBeTruthy();
    form.formPopup.cancel();
    asInternal(form.formPopup)._finishClose();
    await flushPromises();
    expect(field.getComponentRef()).toBeUndefined();
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-111 [判别]: 标题字符串作为 Drawer 根 aria-label 兜底
  // ----------------------------------------------------
  it('AMP-111 [判别]: 标题字符串绑定 aria-label 兜底', async () => {
    const form = useForm({ hobbies: [] }, [createHobbyField()]);
    const { wrapper } = mountProForm({ form });
    await flushPromises();
    await wrapper.find('.pro-field-display').trigger('click');
    await flushPromises();
    expect(wrapper.find('[aria-label="爱好"]').exists()).toBe(true);
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-112 [判别]: 弹层触发器声明 aria-haspopup
  // ----------------------------------------------------
  it('AMP-112 [判别]: 弹层触发器声明 aria-haspopup=dialog', async () => {
    const form = useForm({ hobbies: [] }, [createHobbyField()]);
    const { wrapper } = mountProForm({ form });
    await flushPromises();
    expect(wrapper.find('.pro-field-display').attributes('aria-haspopup')).toBe(
      'dialog'
    );
    wrapper.unmount();
  });
  // AMP-115 [判别]: popup.clearIcon 自定义清空内容
  it('AMP-115 [判别]: popup.clearIcon 替换清空按钮内容', async () => {
    const fields = [
      createHobbyField({
        allowClear: true,
        popup: {
          ...popupFalse,
          clearIcon: () => h('span', { class: 'custom-clear' }, '!'),
        },
      }),
    ];
    const form = useForm({ hobbies: ['阅读'] }, fields);
    const { wrapper } = mountProForm({ form });
    await flushPromises();
    expect(
      wrapper.find('.pro-field-display-clear .custom-clear').exists()
    ).toBe(true);
    expect(wrapper.find('.pro-field-display-clear').text()).toBe('!');
    wrapper.unmount();
  });

  // AMP-116 [判别]: Provider pro-field-popup.clearIcon 生效且字段级优先
  it('AMP-116 [判别]: Provider clearIcon 生效且字段级优先', async () => {
    const provider = {
      [INJECT_CONFIG['pro-field-popup'].injectionKey as symbol]: {
        clearIcon: () => h('span', { class: 'provider-clear' }, 'P'),
      },
    };
    const fields = [createHobbyField({ allowClear: true })];
    const form = useForm({ hobbies: ['阅读'] }, fields);
    const { wrapper } = mountProForm({ form, provide: provider });
    await flushPromises();
    expect(
      wrapper.find('.pro-field-display-clear .provider-clear').exists()
    ).toBe(true);
    wrapper.unmount();

    const fieldFields = [
      createHobbyField({
        allowClear: true,
        popup: {
          ...popupFalse,
          clearIcon: () => h('span', { class: 'field-clear' }, 'F'),
        },
      }),
    ];
    const fieldForm = useForm({ hobbies: ['阅读'] }, fieldFields);
    const fieldLevel = mountProForm({ form: fieldForm, provide: provider });
    await flushPromises();
    expect(
      fieldLevel.wrapper.find('.pro-field-display-clear .field-clear').exists()
    ).toBe(true);
    expect(
      fieldLevel.wrapper
        .find('.pro-field-display-clear .provider-clear')
        .exists()
    ).toBe(false);
    fieldLevel.wrapper.unmount();
  });
  // AMP-117 [判别]: showHeader=false 隐藏整个头部
  it('AMP-117 [判别]: showHeader=false 隐藏头部操作栏', async () => {
    const fields = [
      createHobbyField({ popup: { ...popupFalse, showHeader: false } }),
    ];
    const form = useForm({ hobbies: [] as string[] }, fields);
    const { wrapper } = mountProForm({ form });
    await flushPromises();
    await wrapper.find('.pro-field-display').trigger('click');
    await settle();
    expect(wrapper.find('.pro-field-popup-header').exists()).toBe(false);
    expect(wrapper.find('.pro-field-popup-confirm').exists()).toBe(false);
    expect(wrapper.find('.pro-field-popup-cancel').exists()).toBe(false);
    expect(wrapper.find('[role="dialog"]').attributes('aria-label')).toBe(
      '爱好'
    );
    form.formPopup.cancel();
    wrapper.unmount();
  });
  // AMP-118 [判别]: 支持 allowClear 的组件默认启用
  it('AMP-118 [判别]: select 未显式 allowClear 时默认展示清空入口', async () => {
    const fields = [createSelectField()];
    const form = useForm({ skill: 'fe' }, fields);
    const { wrapper } = mountProForm({ form });
    await flushPromises();
    expect(wrapper.find('.pro-field-display-clear').exists()).toBe(true);
    await wrapper.find('.pro-field-display-clear').trigger('click');
    await flushPromises();
    expect(form.getFormData('skill')).toBeUndefined();
    wrapper.unmount();
  });
  // AMP-119 [判别]: 组件级 Provider 可关闭默认清空
  it('AMP-119 [判别]: Provider select.allowClear=false 关闭默认清空', async () => {
    const fields = [createSelectField()];
    const form = useForm({ skill: 'fe' }, fields);
    const wrapper = mount(ProComponentProvider, {
      props: { componentVars: { select: { allowClear: false } } },
      slots: { default: () => h(ProForm, { form }) },
      global: { stubs: { transition: false } },
    });
    await flushPromises();
    expect(wrapper.find('.pro-field-display-clear').exists()).toBe(false);
    wrapper.unmount();
  });
});
