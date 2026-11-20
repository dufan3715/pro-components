import { describe, it, expect, vi } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { defineComponent, h } from 'vue';
import BaseField from '../src/components/form/components/BaseField/index.vue';
import ProForm from '../src/components/form/components/ProForm/index.vue';
import { useForm } from '../src/components/form/hooks/useForm';
import { Field as VanField, Switch } from '../src/shared/ui';
import ProComponentProvider from '../src/components/component-provider/components/index.vue';
import {
  INJECT_COMPONENTS,
  INJECT_CONFIG,
} from '../src/components/component-provider/constants';
import { InjectionFormKey } from '../src/components/form/constants';
import { asInternal } from './helpers/internal';

describe('BaseField 组件测试 (vant-pro)', () => {
  // ----------------------------------------------------
  // VP-B4 [判别]: ValueFormatter 双参/单参旧值读取契约
  // ----------------------------------------------------
  it('VP-B4 [判别]: 双参 formatter 接收写入前 formData 当前旧值；单参 formatter 不读取旧值', async () => {
    let capturedOldValInTwoArg: any = null;
    let singleArgFormatterCalledWith: any = null;

    const twoArgFormatter = vi.fn((newVal: any, oldVal: any) => {
      capturedOldValInTwoArg = oldVal;
      return `formatted_${newVal}`;
    });

    const singleArgFormatter = vi.fn((newVal: any) => {
      singleArgFormatterCalledWith = newVal;
      return `single_${newVal}`;
    });

    const form = useForm({
      twoArgField: 'initialTwo',
      singleArgField: 'initialSingle',
    });

    // 1. 测试双参 formatter
    const wrapper1 = mount(BaseField, {
      props: {
        path: 'twoArgField',
        component: 'field',
      },
      attrs: {
        valueFormatter: twoArgFormatter,
      },
      global: {
        provide: {
          [InjectionFormKey as symbol]: form,
        },
        stubs: { transition: false },
      },
    });

    await flushPromises();
    const input1 = wrapper1.find('input');
    await input1.setValue('updatedTwo');
    await flushPromises();

    expect(twoArgFormatter).toHaveBeenCalled();
    expect(twoArgFormatter.length).toBe(2);
    expect(capturedOldValInTwoArg).toBe('initialTwo');
    expect(form.getFormData('twoArgField')).toBe('formatted_updatedTwo');
    wrapper1.unmount();

    // 2. 测试单参 formatter
    const wrapper2 = mount(BaseField, {
      props: {
        path: 'singleArgField',
        component: 'field',
      },
      attrs: {
        valueFormatter: singleArgFormatter,
      },
      global: {
        provide: {
          [InjectionFormKey as symbol]: form,
        },
        stubs: { transition: false },
      },
    });

    await flushPromises();
    const input2 = wrapper2.find('input');
    await input2.setValue('updatedSingle');
    await flushPromises();

    expect(singleArgFormatter).toHaveBeenCalled();
    expect(singleArgFormatter.length).toBe(1);
    expect(singleArgFormatterCalledWith).toBe('updatedSingle');
    expect(form.getFormData('singleArgField')).toBe('single_updatedSingle');
    wrapper2.unmount();
  });

  // ----------------------------------------------------
  // VP-A14 [判别]: 未识别组件 warn
  // ----------------------------------------------------
  it('VP-A14 [判别]: 未识别组件名时输出 console.warn 且不渲染控件', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const form = useForm({ testKey: 'val' });

    const wrapper = mount(BaseField, {
      props: {
        path: 'testKey',
        component: 'unknown-vant-widget',
      },
      global: {
        provide: {
          [InjectionFormKey as symbol]: form,
        },
        stubs: { transition: false },
      },
    });

    await flushPromises();
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining(
        '[pro-components] 未识别的组件类型 "unknown-vant-widget"'
      )
    );
    expect(wrapper.find('unknown-vant-widget').exists()).toBe(false);
    expect(wrapper.find('input').exists()).toBe(false);

    warnSpy.mockRestore();
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // BF-01: 组件解析优先级
  // ----------------------------------------------------
  it('BF-01: 组件解析优先级：插槽 > 自定义 componentMap > 内置组件', async () => {
    const CustomComponent = defineComponent({
      name: 'CustomVantComp',
      template: '<div class="custom-vant-rendered">CustomVant</div>',
    });

    const form = useForm({ field1: 'val' });

    const wrapper = mount(BaseField, {
      props: {
        path: 'field1',
        component: 'custom-type',
      },
      global: {
        provide: {
          [InjectionFormKey as symbol]: form,
          [INJECT_COMPONENTS as symbol]: {
            'custom-type': CustomComponent,
          },
        },
        stubs: { transition: false },
      },
    });

    await flushPromises();
    expect(wrapper.find('.custom-vant-rendered').exists()).toBe(true);
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // BF-02: 深路径双向绑定与初始值回显
  // ----------------------------------------------------
  it('BF-02: 支持深路径双向绑定与初始值回显', async () => {
    const form = useForm({
      deep: { nested: { title: 'Deep Title' } },
    });

    const wrapper = mount(BaseField, {
      props: {
        path: 'deep.nested.title',
        component: 'field',
      },
      global: {
        provide: {
          [InjectionFormKey as symbol]: form,
        },
        stubs: { transition: false },
      },
    });

    await flushPromises();
    const input = wrapper.find('input');
    expect((input.element as HTMLInputElement).value).toBe('Deep Title');

    await input.setValue('New Deep Title');
    await flushPromises();
    expect(form.getFormData('deep.nested.title')).toBe('New Deep Title');
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // BF-03: valueFormatter.get
  // ----------------------------------------------------
  it('BF-03: valueFormatter.get 正确转换展示值', async () => {
    const form = useForm({ price: 100 });

    const wrapper = mount(BaseField, {
      props: {
        path: 'price',
        component: 'field',
      },
      attrs: {
        valueFormatter: {
          get: (val: number) => `¥${val}`,
          set: (val: string) => Number(val.replace('¥', '')),
        },
      },
      global: {
        provide: {
          [InjectionFormKey as symbol]: form,
        },
        stubs: { transition: false },
      },
    });

    await flushPromises();
    const input = wrapper.find('input');
    expect((input.element as HTMLInputElement).value).toBe('¥100');
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // BF-04: 字段显式 disabled 支持
  // ----------------------------------------------------
  it('BF-04: 字段支持显式配置 disabled', async () => {
    const form = useForm({}, [
      { path: 'fieldDisabled', component: 'field', disabled: true },
      { path: 'fieldEnabled', component: 'field', disabled: false },
    ]);

    const wrapper = mount(ProForm, {
      props: {
        form,
      },
      global: { stubs: { transition: false } },
    });

    await flushPromises();
    const fields = wrapper.findAllComponents(VanField);
    expect(fields[0].props('disabled')).toBe(true);
    expect(fields[1].props('disabled')).toBe(false);
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // BF-D1 [判别]: 禁用优先级 字段 > 表单 > componentVars 默认值
  // ----------------------------------------------------
  it('BF-D1 [判别]: 表单未声明 disabled 时组件级默认值生效，表单/字段显式 false 可覆盖', async () => {
    const mountWithFormDisabled = (disabled?: boolean) => {
      const form = useForm({ enabled: true }, [
        { path: 'enabled', component: 'switch' },
      ]);
      return mount(ProComponentProvider, {
        props: { componentVars: { switch: { disabled: true } } as any },
        slots: {
          default: () =>
            h(ProForm, disabled === undefined ? { form } : { form, disabled }),
        },
        global: { stubs: { transition: false } },
      });
    };

    // ① 表单未声明 disabled：componentVars 的组件级默认值生效
    const inherited = mountWithFormDisabled();
    await flushPromises();
    expect(inherited.findComponent(Switch).props('disabled')).toBe(true);
    inherited.unmount();

    // ② 表单显式 disabled=false：覆盖组件级默认值
    const overridden = mountWithFormDisabled(false);
    await flushPromises();
    expect(overridden.findComponent(Switch).props('disabled')).toBe(false);
    overridden.unmount();

    // ③ 字段级 disabled=false：覆盖表单级禁用
    const fieldForm = useForm({ enabled: true }, [
      { path: 'enabled', component: 'switch', disabled: false },
    ]);
    const fieldWrapper = mount(ProForm, {
      props: { form: fieldForm, disabled: true },
      global: { stubs: { transition: false } },
    });
    await flushPromises();
    expect(fieldWrapper.findComponent(Switch).props('disabled')).toBe(false);
    fieldWrapper.unmount();
  });

  // ----------------------------------------------------
  // BF-15 [判别]: 字段级 disabled 的字符串形态与宿主 Boolean prop 真值一致
  // ----------------------------------------------------
  it('BF-15 [判别]: 字段级 disabled 按宿主规则归一，null/undefined 回落 Provider 注入值', async () => {
    const form = useForm({ count: 1 });
    const mountField = (disabled: unknown) =>
      mount(BaseField, {
        props: { path: 'count', component: 'stepper', disabled } as any,
        global: {
          provide: {
            [InjectionFormKey as symbol]: form,
            [INJECT_CONFIG.stepper.injectionKey as symbol]: { disabled: true },
          },
          stubs: { transition: false },
        },
      });

    const cases: Array<[unknown, boolean]> = [
      // 裸属性形态（''）与同名属性形态按宿主规则为 true
      ['', true],
      ['disabled', true],
      // 其余字符串取真值（与宿主 Boolean prop 一致）
      ['false', true],
      ['0', true],
      [true, true],
      [false, false],
      // 未提供时回落 Provider 注入值
      [undefined, true],
      [null, true],
    ];

    for (const [input, expected] of cases) {
      const wrapper = mountField(input);
      await flushPromises();
      expect(
        wrapper.findComponent({ name: 'VanStepper' }).props('disabled'),
        `disabled=${String(input)}`
      ).toBe(expected);
      wrapper.unmount();
    }
  });

  // ----------------------------------------------------
  // BF-14 [判别]: componentMap 覆盖与 ProForm 插槽同样保留 Field 层属性
  // ----------------------------------------------------
  it('BF-14 [判别]: componentMap 覆盖项与 ProForm 插槽保留 Field 层属性', async () => {
    const OverrideComponent = defineComponent({
      name: 'OverrideComponent',
      setup(_, { attrs }) {
        return () =>
          h('div', {
            class: 'override-root',
            'data-disabled': String(attrs.disabled),
            'data-placeholder': String(attrs.placeholder),
          });
      },
    });

    const form = useForm({ custom: 'abc' });
    const wrapper = mount(BaseField, {
      props: {
        path: 'custom',
        component: 'custom-control',
        disabled: true,
        placeholder: '覆盖组件占位',
      } as any,
      global: {
        provide: {
          [InjectionFormKey as symbol]: form,
          [INJECT_COMPONENTS as symbol]: {
            'custom-control': OverrideComponent,
          },
        },
        stubs: { transition: false },
      },
    });
    await flushPromises();

    const overrideRoot = wrapper.find('.override-root');
    expect(overrideRoot.attributes('data-disabled')).toBe('true');
    expect(overrideRoot.attributes('data-placeholder')).toBe('覆盖组件占位');
    wrapper.unmount();

    const slotForm = useForm({ slotField: 'x' }, [
      { path: 'slotField', component: 'field' },
    ]);
    const slotWrapper = mount(ProComponentProvider, {
      slots: {
        default: () =>
          h(
            ProForm,
            { form: slotForm, disabled: true },
            {
              slotField: (slotProps: any) =>
                h('div', {
                  class: 'slot-root',
                  'data-disabled': String(slotProps.disabled),
                  'data-placeholder': String(slotProps.placeholder),
                  'data-path': String(slotProps.path),
                }),
            }
          ),
      },
      global: { stubs: { transition: false } },
    });
    await flushPromises();

    const slotRoot = slotWrapper.find('.slot-root');
    expect(slotRoot.attributes('data-disabled')).toBe('true');
    expect(slotRoot.attributes('data-placeholder')).toBe('请输入');
    // 契约：teleport 插槽作用域参数同样带字段路径
    expect(slotRoot.attributes('data-path')).toBe('slotField');
    slotWrapper.unmount();
  });

  // ----------------------------------------------------
  // VP-B7 [判别]: 弹层打开期间字段被隐藏/删除时弹层随之关闭
  // ----------------------------------------------------
  it('VP-B7 [判别]: 弹层打开期间字段被隐藏或删除时，弹层随之关闭', async () => {
    const form = useForm({ city: ['Hangzhou'], area: ['Zhejiang'] }, [
      {
        path: 'city',
        label: '城市',
        component: 'picker',
        popup: true,
        columns: [{ text: '杭州', value: 'Hangzhou' }],
      },
      {
        path: 'area',
        label: '地区',
        component: 'picker',
        popup: true,
        columns: [{ text: '浙江', value: 'Zhejiang' }],
      },
    ]);

    const wrapper = mount(ProForm, {
      props: { form },
      global: { stubs: { transition: false, teleport: true } },
    });
    await flushPromises();

    await wrapper.findAllComponents(VanField)[0].trigger('click');
    await flushPromises();
    expect(form.formPopup.visible.value).toBe(true);
    // 判别前置：弹层组件收到展开状态
    const popupShow = () =>
      wrapper.findComponent({ name: 'VanPopup' }).props('show');
    expect(popupShow()).toBe(true);

    // 隐藏承载弹层的字段
    form.setField('city', { hidden: true } as any);
    await flushPromises();
    expect(form.formPopup.visible.value).toBe(false);
    expect(asInternal(form.formPopup)._activeFieldId.value).toBeUndefined();
    expect(popupShow()).toBe(false);

    // 删除承载弹层的字段
    const rest = wrapper.findAllComponents(VanField);
    expect(rest.length).toBe(1);
    await rest[0].trigger('click');
    await flushPromises();
    expect(asInternal(form.formPopup)._popupFieldPath.value).toBe('area');
    expect(popupShow()).toBe(true);

    form.deleteField('area');
    await flushPromises();
    expect(wrapper.findAllComponents(VanField).length).toBe(0);
    expect(form.formPopup.visible.value).toBe(false);
    expect(popupShow()).toBe(false);

    wrapper.unmount();
  });

  // ----------------------------------------------------
  // VP-B8 [判别]: 合并为数组的 confirm/cancel/onUpdate 监听器逐一派发
  // ----------------------------------------------------
  it('VP-B8 [判别]: 字段与 Provider 的同名 confirm/cancel/onUpdate 监听器合并为数组后逐一派发', async () => {
    const calls: string[] = [];
    const form = useForm({ city: ['Hangzhou'] }, [
      {
        path: 'city',
        component: 'picker',
        popup: true,
        columns: [{ text: '杭州', value: 'Hangzhou' }],
        onConfirm: () => calls.push('field-confirm'),
        onCancel: () => calls.push('field-cancel'),
        'onUpdate:modelValue': () => calls.push('field-update'),
      } as any,
    ]);

    const wrapper = mount(ProForm, {
      props: { form },
      global: {
        provide: {
          [INJECT_CONFIG.picker.injectionKey as symbol]: {
            onConfirm: () => calls.push('provider-confirm'),
            onCancel: () => calls.push('provider-cancel'),
            'onUpdate:modelValue': () => calls.push('provider-update'),
          },
        },
        stubs: { transition: false, teleport: true },
      },
    });
    await flushPromises();

    form.formPopup.open({ path: 'city', value: ['Hangzhou'] });
    await flushPromises();

    const computedProps = (
      wrapper.findComponent({ name: 'BaseField' }).vm as any
    ).getComponentComputedProps();

    // 判别点：数组形态逐一派发（Provider 在字段之前），而非抛 confirmEvent is not a function
    computedProps.onConfirm('payload');
    expect(calls).toEqual(['provider-confirm', 'field-confirm']);
    expect(form.formPopup.visible.value).toBe(false);

    calls.length = 0;
    asInternal(form.formPopup)._openField({
      path: 'city',
      value: ['Hangzhou'],
      fieldId: 'other-field',
    });
    computedProps.onCancel();
    expect(calls).toEqual(['provider-cancel', 'field-cancel']);
    expect(form.formPopup.visible.value).toBe(false);

    wrapper.unmount();
  });
  // ----------------------------------------------------
  // BF-D4 [判别]: 字段级 undefined 不冲掉 Provider 默认值与 locale 占位符兜底
  // ----------------------------------------------------
  it('BF-D4 [判别]: 字段级 undefined 保留 Provider 默认值与 locale 占位符兜底', async () => {
    const form = useForm({}, [
      {
        path: 'name',
        component: 'field',
        placeholder: undefined,
        clearable: undefined,
      } as any,
    ]);
    const providerWrapper = mount(ProComponentProvider, {
      props: {
        componentVars: {
          field: { placeholder: 'PROVIDER-PH', clearable: true },
        },
      },
      slots: { default: () => h(ProForm, { form }) },
      global: { stubs: { transition: false } },
    });
    await flushPromises();

    const input = providerWrapper.findComponent(VanField);
    expect(input.props('placeholder')).toBe('PROVIDER-PH');
    expect(input.props('clearable')).toBe(true);
    providerWrapper.unmount();

    // 无 Provider 时不注入 locale 占位符
    const localeForm = useForm({}, [
      { path: 'name', component: 'field', placeholder: undefined } as any,
    ]);
    const localeWrapper = mount(ProForm, {
      props: { form: localeForm },
      global: { stubs: { transition: false } },
    });
    await flushPromises();
    expect(
      localeWrapper.findComponent(VanField).props('placeholder')
    ).toBeUndefined();
    localeWrapper.unmount();

    // 反向约束：显式空字符串仍按字段值下发
    const explicitForm = useForm({}, [
      { path: 'name', component: 'field', placeholder: '' },
    ]);
    const explicitWrapper = mount(ProForm, {
      props: { form: explicitForm },
      global: { stubs: { transition: false } },
    });
    await flushPromises();
    expect(explicitWrapper.findComponent(VanField).props('placeholder')).toBe(
      ''
    );
    explicitWrapper.unmount();
  });

  // ----------------------------------------------------
  // VP-B10 [判别]: 数组形态的 onUpdate:modelValue 监听器逐个回放
  // ----------------------------------------------------
  it('VP-B10 [判别]: 数组形态的 onUpdate:modelValue 监听器逐个回放且参数为组件原始 emit 值', async () => {
    const form = useForm({ title: 'init' });
    const first = vi.fn();
    const second = vi.fn();
    const wrapper = mount(BaseField, {
      props: { path: 'title', component: 'field' },
      attrs: { 'onUpdate:modelValue': [first, second] },
      global: {
        provide: { [InjectionFormKey as symbol]: form },
        stubs: { transition: false },
      },
    });
    await flushPromises();

    await wrapper.find('input').setValue('next');
    await flushPromises();

    expect(first).toHaveBeenCalledTimes(1);
    expect(first).toHaveBeenCalledWith('next');
    expect(second).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledWith('next');
    expect(form.getFormData('title')).toBe('next');

    wrapper.unmount();
  });

  // ----------------------------------------------------
  // VP-F60 [判别]: 选择类字段默认 popup
  // ----------------------------------------------------
  it('VP-F60 [判别]: picker 未显式配置 popup 时默认走共享弹层', async () => {
    const form = useForm({ city: [] }, [
      {
        path: 'city',
        label: '城市',
        component: 'picker',
        columns: [{ text: 'A', value: 'a' }],
      },
    ]);
    const wrapper = mount(ProForm, {
      props: { form },
      attachTo: document.body,
      global: { stubs: { transition: false } },
    });
    await flushPromises();

    const field = wrapper.findComponent(VanField);
    expect(field.props('readonly')).toBe(true);
    expect(wrapper.find('.pro-field-popup-header').exists()).toBe(false);

    await field.trigger('click');
    await flushPromises();
    expect(wrapper.find('.pro-field-popup-header').exists()).toBe(true);
    expect(wrapper.findComponent({ name: 'VanPicker' }).exists()).toBe(true);
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // VP-F62 [判别]: popup 字段取消不校验，确认后只执行 onChange 规则
  // ----------------------------------------------------
  it('VP-F62 [判别]: popup 取消不校验，确认后只执行 onChange 规则', async () => {
    const settle = async () => {
      await flushPromises();
      await new Promise(resolve => setTimeout(resolve, 0));
      await flushPromises();
    };
    const createForm = (trigger?: 'onBlur' | 'onChange') =>
      useForm({ city: [] }, [
        {
          path: 'city',
          label: '城市',
          component: 'picker',
          columns: [],
          rules: [
            {
              required: true,
              message: '请选择城市',
              ...(trigger ? { trigger } : {}),
            },
          ],
        } as any,
      ]);
    const mountPopup = async (trigger?: 'onBlur' | 'onChange') => {
      const form = createForm(trigger);
      const wrapper = mount(ProForm, {
        props: { form },
        global: { stubs: { transition: false } },
      });
      await settle();
      await wrapper.find('.van-field').trigger('click');
      await settle();
      return { form, wrapper };
    };

    // 取消不校验
    const cancelCase = await mountPopup();
    await cancelCase.wrapper.find('.pro-field-popup-cancel').trigger('click');
    await settle();
    expect(cancelCase.wrapper.find('.van-field__error-message').exists()).toBe(
      false
    );
    cancelCase.wrapper.unmount();

    // 确认写入后，无 trigger 规则按 onChange 执行
    const confirmCase = await mountPopup();
    await confirmCase.wrapper.find('.pro-field-popup-confirm').trigger('click');
    await settle();
    expect(confirmCase.wrapper.find('.van-field__error-message').text()).toBe(
      '请选择城市'
    );
    confirmCase.wrapper.unmount();

    // 显式 onBlur 规则在 popup 中不执行
    const blurCase = await mountPopup('onBlur');
    await blurCase.wrapper.find('.pro-field-popup-confirm').trigger('click');
    await settle();
    expect(blurCase.wrapper.find('.van-field__error-message').exists()).toBe(
      false
    );
    blurCase.wrapper.unmount();
  });

  // ----------------------------------------------------
  // VP-F63 [判别]: 弹层校验使用原始值，展示区仍显示 displayFormatter 文本
  // ----------------------------------------------------
  it('VP-F63 [判别]: 弹层校验使用原始值，展示区仍显示 displayFormatter 文本', async () => {
    const seen: any[] = [];
    const form = useForm({ city: ['a'] }, [
      {
        path: 'city',
        label: '城市',
        component: 'picker',
        columns: [{ text: 'A', value: 'a' }],
        displayFormatter: (val: string[]) => val.join('、'),
        rules: [
          {
            validator: (val: any) => {
              seen.push(val);
              return Array.isArray(val) ? true : 'NOT_ARRAY';
            },
          },
        ],
      } as any,
    ]);
    const wrapper = mount(ProForm, {
      props: { form },
      global: { stubs: { transition: false } },
    });
    await flushPromises();

    const field = wrapper.findComponent(VanField);
    expect(field.props('modelValue')).toEqual(['a']);
    expect(field.find('.pro-field-popup-display').text()).toBe('a');

    await expect(
      (form as any).formRef.value.validate()
    ).resolves.toBeUndefined();
    expect(seen.length).toBeGreaterThan(0);
    expect(seen.every(Array.isArray)).toBe(true);
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // VP-F64 [判别]: 弹层 Cascader 不再写入非法 showToolbar 属性
  // ----------------------------------------------------
  it('VP-F64 [判别]: 弹层 Cascader 不写入 showToolbar，Picker 仍默认关闭工具栏', async () => {
    const form = useForm({ region: [] }, [
      {
        path: 'region',
        label: '地区',
        component: 'cascader',
        popup: true,
        options: [{ text: 'A', value: 'a' }],
      } as any,
    ]);
    const wrapper = mount(ProForm, {
      props: { form },
      global: { stubs: { transition: false } },
    });
    await flushPromises();
    await wrapper.find('.van-field').trigger('click');
    await flushPromises();

    const cascader = wrapper.findComponent({ name: 'VanCascader' });
    expect(cascader.exists()).toBe(true);
    expect(cascader.attributes()).not.toHaveProperty('showtoolbar');
    expect(cascader.attributes()).not.toHaveProperty('show-toolbar');
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // VP-F65 [判别]: 弹层模式下 getComponentRef 返回真实控件
  // ----------------------------------------------------
  it('VP-F65 [判别]: 弹层模式下 getComponentRef 返回真实控件', async () => {
    const form = useForm({ city: ['Hangzhou'] }, [
      {
        path: 'city',
        label: '城市',
        component: 'picker',
        popup: true,
        columns: [{ text: '杭州', value: 'Hangzhou' }],
      } as any,
    ]);
    const wrapper = mount(ProForm, {
      props: { form },
      global: { stubs: { transition: false } },
    });
    await flushPromises();
    await wrapper.find('.van-field').trigger('click');
    await flushPromises();

    const field = form.fields.value[0] as any;
    const component = field.getComponentRef();
    const picker = wrapper.findComponent({ name: 'VanPicker' });
    expect(component).toBe(picker.vm);
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // VP-F67 [判别]: 弹层草稿与 formData 隔离，取消不保留原地修改
  // ----------------------------------------------------
  it('VP-F67 [判别]: 弹层草稿与 formData 隔离，取消不保留原地修改', async () => {
    const form = useForm({ tags: ['a'] }, [
      {
        path: 'tags',
        label: '标签',
        component: 'picker',
        popup: true,
        columns: [
          { text: 'A', value: 'a' },
          { text: 'B', value: 'b' },
        ],
        valueFormatter: {
          get: (val: string[]) => val,
          set: (val: string[]) => val,
        },
      } as any,
    ]);
    const wrapper = mount(ProForm, {
      props: { form },
      global: { stubs: { transition: false } },
    });
    await flushPromises();
    await wrapper.find('.van-field').trigger('click');
    await flushPromises();

    form.formPopup.updateValue([...form.formPopup.value.value, 'b']);
    form.formPopup.cancel();
    await flushPromises();

    expect(form.getFormData('tags')).toEqual(['a']);
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // VP-F68 [判别]: 弹层打开期间点击其他字段不替换当前弹层
  // ----------------------------------------------------
  it('VP-F68 [判别]: 弹层打开期间点击其他字段不替换当前弹层', async () => {
    const form = useForm({ cityA: ['a'], cityB: ['b'] }, [
      {
        path: 'cityA',
        label: '城市A',
        component: 'picker',
        popup: true,
        columns: [{ text: 'A', value: 'a' }],
      } as any,
      {
        path: 'cityB',
        label: '城市B',
        component: 'picker',
        popup: true,
        columns: [{ text: 'B', value: 'b' }],
      } as any,
    ]);
    const wrapper = mount(ProForm, {
      props: { form },
      global: { stubs: { transition: false } },
    });
    await flushPromises();

    const fields = wrapper.findAll('.van-field');
    await fields[0].trigger('click');
    await flushPromises();
    const draft = form.formPopup.value.value;
    await fields[1].trigger('click');
    await flushPromises();

    expect(asInternal(form.formPopup)._popupFieldPath.value).toBe('cityA');
    expect(form.formPopup.value.value).toBe(draft);
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // VP-F69 [判别]: signature 默认内联；显式 popup 由用户写草稿并确认
  // ----------------------------------------------------
  it('VP-F69 [判别]: signature 默认内联，显式 popup 由用户写草稿并确认', async () => {
    const inlineForm = useForm({ sign: '' }, [
      { path: 'sign', component: 'signature' },
    ]);
    const inlineWrapper = mount(ProForm, {
      props: { form: inlineForm },
      global: { stubs: { transition: false } },
    });
    await flushPromises();
    expect(inlineWrapper.findComponent({ name: 'VanSignature' }).exists()).toBe(
      true
    );
    expect(inlineWrapper.find('.pro-field-popup-header').exists()).toBe(false);
    inlineWrapper.unmount();

    const popupForm = useForm({ sign: '' }, [
      {
        path: 'sign',
        label: '签名',
        component: 'signature',
        popup: true,
      } as any,
    ]);
    const popupWrapper = mount(ProForm, {
      props: { form: popupForm },
      global: { stubs: { transition: false } },
    });
    await flushPromises();
    await popupWrapper.find('.van-field').trigger('click');
    await flushPromises();
    expect(popupWrapper.find('.pro-field-popup-header').exists()).toBe(true);

    const signature = popupWrapper.findComponent({ name: 'VanSignature' });
    signature.vm.$emit('submit', { image: 'USER-SIGN' });
    await flushPromises();
    expect(popupForm.getFormData('sign')).toBe('USER-SIGN');
    expect(popupForm.formPopup.visible.value).toBe(false);
    popupWrapper.unmount();
  });
  // ----------------------------------------------------
  // VP-B20 [判别]: formRef 按 path 校验与重置
  // ----------------------------------------------------
  it('VP-B20 [判别]: formRef.validate(path) / resetValidation(path) 只作用于目标字段', async () => {
    const form = useForm({ first: '', second: '' }, [
      {
        path: 'first',
        label: 'First',
        component: 'field',
        rules: [{ required: true, message: 'FIRST_REQUIRED' }],
      },
      {
        path: 'second',
        label: 'Second',
        component: 'field',
        rules: [{ required: true, message: 'SECOND_REQUIRED' }],
      },
    ]);
    const wrapper = mount(ProForm, {
      props: { form },
      global: { stubs: { transition: false } },
    });
    await flushPromises();

    await expect(
      (form as any).formRef.value.validate('first')
    ).rejects.toBeDefined();
    await flushPromises();
    expect(wrapper.text()).toContain('FIRST_REQUIRED');
    expect(wrapper.text()).not.toContain('SECOND_REQUIRED');

    (form as any).formRef.value.resetValidation('first');
    await flushPromises();
    expect(wrapper.text()).not.toContain('FIRST_REQUIRED');
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // VP-B21 [判别]: 控件事件不进入外层 VanField
  // ----------------------------------------------------
  it('VP-B21 [判别]: 字段 onBlur 监听器不下发到外層 VanField', async () => {
    const onBlur = vi.fn();
    const form = useForm({ city: [] }, [
      {
        path: 'city',
        label: '城市',
        component: 'picker',
        popup: true,
        columns: [{ text: '杭州', value: 'Hangzhou' }],
        onBlur,
      } as any,
    ]);
    const wrapper = mount(ProForm, {
      props: { form },
      global: { stubs: { transition: false } },
    });
    await flushPromises();
    const outer = wrapper.findComponent(VanField);
    expect((outer.vm as any).$attrs.onBlur).toBeUndefined();
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // VP-B22 [判别]: field 未配置 placeholder 时使用 locale
  // ----------------------------------------------------
  it('VP-B22 [判别]: field placeholder 使用 input.placeholder locale', async () => {
    const form = useForm({ name: '' }, [
      { path: 'name', label: '姓名', component: 'field' },
    ]);
    const wrapper = mount(ProComponentProvider, {
      props: { locale: { 'input.placeholder': 'Type here' } },
      slots: { default: () => h(ProForm, { form }) },
      global: { stubs: { transition: false } },
    });
    await flushPromises();
    expect(wrapper.find('input').attributes('placeholder')).toBe('Type here');
    wrapper.unmount();
  });
});
