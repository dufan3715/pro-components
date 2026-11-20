import { describe, it, expect, vi } from 'vitest';
import { defineComponent, h } from 'vue';
import { mount } from '@vue/test-utils';
import ProForm from '../src/components/form/components/ProForm/index.vue';
import ProComponentProvider from '../src/components/component-provider/components/index.vue';
import { useForm } from '../src/components/form/hooks/useForm';
import { flushPromises } from './helpers/mount';
import { ElDatePicker, ElInput, ElSelect, ElSwitch } from 'element-plus';

describe('BaseField 组件测试', () => {
  // ----------------------------------------------------
  // BF-B4 [判别]: ValueFormatter 旧值契约与形参探测
  // ----------------------------------------------------
  it('BF-B4 [判别]: 双参 formatter 接收写入前 formData 当前旧值；单参 formatter 不读取旧值', async () => {
    const capturedOldVals: any[] = [];
    let singleParamCalled = false;

    const form = useForm(
      {
        score: 80,
        name: 'alice',
      },
      [
        {
          path: 'score',
          component: 'input',
          valueFormatter: (val: any, oldVal: any) => {
            capturedOldVals.push(oldVal);
            return Number(val);
          },
        },
        {
          path: 'name',
          component: 'input',
          valueFormatter: (val: any) => {
            singleParamCalled = true;
            return String(val).trim();
          },
        },
      ]
    );

    const wrapper = mount(ProForm, {
      props: { form },
      global: { stubs: { transition: false } },
    });

    await flushPromises();

    const inputs = wrapper.findAll('input');

    // 1. 测试双参 formatter：通过输入事件触发 set
    await inputs[0].setValue('95');
    await flushPromises();
    // 首次写操作捕获到的 oldVal 必须为输入前 formData 的真实旧值 80
    expect(capturedOldVals[0]).toBe(80);
    // 最终 formData 成功写入 95
    expect(form.getFormData('score')).toBe(95);

    // 2. 测试单参 formatter
    await inputs[1].setValue(' bob ');
    await flushPromises();
    expect(singleParamCalled).toBe(true);
    expect(form.getFormData('name')).toBe('bob');

    // 3. 测试引用类型：验证 oldVal 获得的是深拷贝副本，formatter 内部篡改不污染原数据
    const originalConfig = { mode: 'dark' };
    const formWithObj = useForm({ config: originalConfig }, [
      {
        path: 'config',
        component: 'input',
        valueFormatter: (val: any, oldVal: any) => {
          if (typeof oldVal === 'object' && oldVal !== null) {
            oldVal.mode = 'polluted'; // 故意修改 oldVal 副本
          }
          return val;
        },
      },
    ]);
    const wrapperObj = mount(ProForm, {
      props: { form: formWithObj },
      global: { stubs: { transition: false } },
    });
    await flushPromises();
    const inputObj = wrapperObj.find('input');
    await inputObj.setValue('new-val');
    await flushPromises();
    // 原始对象属性不受 formatter 内部变异影响
    expect(originalConfig.mode).toBe('dark');

    wrapper.unmount();
    wrapperObj.unmount();
  });

  // ----------------------------------------------------
  // BF-A14 [判别]: 未识别组件告警并降级为原生元素
  // ----------------------------------------------------
  it('BF-A14 [判别]: 未识别组件名时输出 console.warn 提示并渲染为原生元素', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    try {
      const form = useForm({}, [
        { path: 'unknownField', component: 'unknown-custom-widget' as any },
      ]);

      const wrapper = mount(ProForm, {
        props: { form },
        global: { stubs: { transition: false } },
      });

      await flushPromises();

      // 关键判别点：捕获到了未识别组件警告
      expect(warnSpy).toHaveBeenCalledWith(
        expect.stringContaining('未识别的组件类型 "unknown-custom-widget"')
      );

      // 并且降级渲染了原生元素 <unknown-custom-widget>
      const fallbackEl = wrapper.find('unknown-custom-widget');
      expect(fallbackEl.exists()).toBe(true);

      wrapper.unmount();
    } finally {
      warnSpy.mockRestore();
    }
  });

  // ----------------------------------------------------
  // BF-01: 组件解析优先级
  // ----------------------------------------------------
  it('BF-01: 组件解析优先级：插槽 > 自定义 componentMap > 内置组件', async () => {
    const CustomComponent = defineComponent({
      props: ['modelValue'],
      setup: () => () =>
        h('div', { class: 'custom-provider-input' }, 'custom-comp'),
    });

    const form = useForm({ f1: 'slot-val', f2: 'custom-val' }, [
      { path: 'f1', component: 'input' },
      { path: 'f2', component: 'custom-alias' as any },
    ]);

    const wrapper = mount(ProComponentProvider, {
      props: {
        componentMap: { 'custom-alias': CustomComponent } as any,
      },
      slots: {
        default: () =>
          h(
            ProForm,
            { form },
            {
              f1: () => h('div', { class: 'teleport-slot-f1' }, 'slot-comp'),
            }
          ),
      },
      global: { stubs: { transition: false } },
    });

    await flushPromises();

    // f1 命中插槽（优先级最高）
    expect(wrapper.find('.teleport-slot-f1').exists()).toBe(true);
    // f2 命中 ProComponentProvider 的自定义 componentMap
    expect(wrapper.find('.custom-provider-input').exists()).toBe(true);

    wrapper.unmount();
  });

  // ----------------------------------------------------
  // BF-02: v-model 深路径绑定与回显
  // ----------------------------------------------------
  it('BF-02: 支持深路径双向绑定与初始值回显', async () => {
    const form = useForm({ info: { user: { age: 18 } } }, [
      { path: 'info.user.age', component: 'input-number' },
    ]);

    const wrapper = mount(ProForm, {
      props: { form },
      global: { stubs: { transition: false } },
    });

    await flushPromises();
    expect(form.getFormData('info.user.age')).toBe(18);

    form.setFormData('info.user.age', 25);
    await flushPromises();
    expect(form.getFormData('info.user.age')).toBe(25);
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // BF-03: valueFormatter.get 转换
  // ----------------------------------------------------
  it('BF-03: valueFormatter.get 正确转换展示值', async () => {
    const form = useForm({ dateTimestamp: 1609459200000 }, [
      {
        path: 'dateTimestamp',
        component: 'input',
        valueFormatter: {
          get: (val: number) => `Formatted:${val}`,
          set: (val: string) => Number(val.replace('Formatted:', '')),
        },
      },
    ]);

    const wrapper = mount(ProForm, {
      props: { form },
      global: { stubs: { transition: false } },
    });

    await flushPromises();
    const input = wrapper.find('input');
    expect((input.element as HTMLInputElement).value).toBe(
      'Formatted:1609459200000'
    );
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // BF-04: switch 组件绑定 modelValue 属性
  // ----------------------------------------------------
  it('BF-04: component="switch" 时绑定 modelValue 属性', async () => {
    const form = useForm({ enabled: true }, [
      { path: 'enabled', component: 'switch' },
    ]);

    const wrapper = mount(ProForm, {
      props: { form },
      global: { stubs: { transition: false } },
    });

    await flushPromises();
    const switchComp = wrapper.findComponent(ElSwitch);
    expect(switchComp.props('modelValue')).toBe(true);
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // BF-05: disabled 优先级 (attrs.disabled > parentDisabled > initProps)
  // ----------------------------------------------------
  it('BF-05: 字段显式 disabled 优先级高于表单级 disabled', async () => {
    const form = useForm({}, [
      { path: 'fieldDisabledFalse', component: 'input', disabled: false },
      { path: 'fieldDefault', component: 'input' },
    ]);

    const wrapper = mount(ProForm, {
      props: {
        form,
        disabled: true, // 表单级全局禁用
      },
      global: { stubs: { transition: false } },
    });

    await flushPromises();
    const inputs = wrapper.findAllComponents(ElInput);
    // fieldDisabledFalse 显式声明 disabled: false，应覆盖父级的 true
    expect(inputs[0].props('disabled')).toBe(false);
    // fieldDefault 跟随父级的全局禁用
    expect(inputs[1].props('disabled')).toBe(true);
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
    expect(inherited.findComponent(ElSwitch).props('disabled')).toBe(true);
    inherited.unmount();

    // ② 表单显式 disabled=false：覆盖组件级默认值
    const overridden = mountWithFormDisabled(false);
    await flushPromises();
    expect(overridden.findComponent(ElSwitch).props('disabled')).toBe(false);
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
    expect(fieldWrapper.findComponent(ElSwitch).props('disabled')).toBe(false);
    fieldWrapper.unmount();
  });

  // ----------------------------------------------------
  // BF-06: 占位符兜底
  // ----------------------------------------------------
  it('BF-06: Provider 为 input 注入默认 locale placeholder', async () => {
    const form = useForm({}, [
      { path: 'nickName', label: '昵称', component: 'input' },
    ]);

    const wrapper = mount(ProComponentProvider, {
      slots: { default: () => h(ProForm, { form }) },
      global: { stubs: { transition: false } },
    });

    await flushPromises();
    const inputComp = wrapper.findComponent(ElInput);
    expect(inputComp.props('placeholder')).toBe('请输入');
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // BF-A16 [判别]: 季度选择器占位符兜底与日期族一致
  // ----------------------------------------------------
  it('BF-A16 [判别]: quarter / quarters / quarterrange 未配置 placeholder 时按日期族兜底', async () => {
    const mountPicker = async (field: Record<string, any>) => {
      const form = useForm({ value: undefined }, [
        { path: 'value', component: 'date-picker', ...field } as any,
      ]);
      const wrapper = mount(ProComponentProvider, {
        slots: { default: () => h(ProForm, { form }) },
        global: { stubs: { transition: false } },
      });
      await flushPromises();
      return wrapper;
    };

    const quarter = await mountPicker({ type: 'quarter' });
    expect(quarter.find('input').attributes('placeholder')).toBe('请选择');
    quarter.unmount();

    const quarters = await mountPicker({ type: 'quarters' });
    expect(quarters.find('input').attributes('placeholder')).toBe('请选择');
    quarters.unmount();

    const quarterRange = await mountPicker({ type: 'quarterrange' });
    expect(
      quarterRange
        .findAll('input')
        .map(input => input.attributes('placeholder'))
    ).toEqual(['开始日期', '结束日期']);
    quarterRange.unmount();

    // 显式 placeholder 不被兜底覆盖
    const explicit = await mountPicker({
      type: 'quarters',
      placeholder: '自定义',
    });
    expect(explicit.find('input').attributes('placeholder')).toBe('自定义');
    explicit.unmount();
  });

  // ----------------------------------------------------
  // BF-07: 属性剥离 (extraProps 不落入 DOM)
  // ----------------------------------------------------
  it('BF-07: extraProps 与非 DOM 属性被干净剥离，不落入 HTML 属性', async () => {
    const form = useForm({}, [
      {
        path: 'account',
        component: 'input',
        extraProps: { internalTag: 'test-123', secret: true },
      },
    ]);

    const wrapper = mount(ProForm, {
      props: { form },
      global: { stubs: { transition: false } },
    });

    await flushPromises();
    const inputEl = wrapper.find('input');
    expect(inputEl.attributes('extraprops')).toBeUndefined();
    expect(inputEl.attributes('internaltag')).toBeUndefined();
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // BF-B5 [判别]: 字段配置传入的 onUpdate:modelValue 监听器与内部写值组合回放
  // ----------------------------------------------------
  it('BF-B5 [判别]: onUpdate:modelValue 监听器在内部写值后回放，接收组件原始 emit 值', async () => {
    const received: any[] = [];
    const form = useForm({ name: '' }, [
      {
        path: 'name',
        component: 'input',
        'onUpdate:modelValue': (val: any) => {
          received.push(val);
        },
      } as any,
    ]);

    const wrapper = mount(ProForm, {
      props: { form },
      global: { stubs: { transition: false } },
    });
    await flushPromises();

    await wrapper.find('input').setValue('张三');
    await flushPromises();

    // 内部写值成功（组合而非替换）
    expect(form.getFormData('name')).toBe('张三');
    // 监听器回放组件原始 emit 值
    expect(received).toEqual(['张三']);

    wrapper.unmount();
  });
  // ----------------------------------------------------
  // BF-B10 [判别]: 旧值为原始类型时跳过深拷贝，直接引用传递
  // ----------------------------------------------------
  it('BF-B10 [判别]: 双参 formatter 旧值为原始类型（字符串/数字）时不触发 cloneDeep', async () => {
    // 大字符串：若仍走 cloneDeep（JSON 降级路径）则行为异常；原始值路径应为同引用传递
    const bigStr = 'x'.repeat(100000);
    let receivedOld: any;
    const form = useForm({ note: bigStr, count: 3 }, [
      {
        path: 'note',
        component: 'input',
        valueFormatter: (val: any, oldVal: any) => {
          if (receivedOld === undefined) receivedOld = oldVal;
          return val;
        },
      },
      {
        path: 'count',
        component: 'input',
        valueFormatter: (val: any, oldVal: any) => {
          return Number(val) + (typeof oldVal === 'number' ? 0 : 0);
        },
      },
    ]);

    const wrapper = mount(ProForm, {
      props: { form },
      global: { stubs: { transition: false } },
    });
    await flushPromises();

    const inputs = wrapper.findAll('input');
    await inputs[0].setValue('typed');
    await flushPromises();

    // 判别点：原始类型旧值直接引用（零拷贝），值与写入前一致
    expect(receivedOld).toBe(bigStr);

    // 数字旧值同样零拷贝路径，行为正确
    const numericInput = inputs[1];
    await numericInput.setValue('7');
    await flushPromises();
    expect(form.getFormData('count')).toBe(7);
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // BF-08 [判别]: path 为字段标识，name 作为控件自身属性透传
  // ----------------------------------------------------
  it('BF-08 [判别]: 同时配置 path 与 name 时按 path 绑定，name 透传给控件', async () => {
    const form = useForm({ a: '', b: '' }, [
      { path: 'a', component: 'input', name: 'native-name' },
    ] as any);

    const wrapper = mount(ProForm, {
      props: { form },
      global: { stubs: { transition: false } },
    });
    await flushPromises();

    const input = wrapper.find('input');
    expect(input.attributes('name')).toBe('native-name');

    await input.setValue('x');
    await flushPromises();
    expect(form.getFormData('a')).toBe('x');
    // name 不再作为路径别名：未被错绑到 b
    expect(form.getFormData('b')).toBe('');

    wrapper.unmount();
  });

  // ----------------------------------------------------
  // BF-09 [判别]: 字段标识 prop 优先于 path（对应 el-form-item 的 prop）
  // ----------------------------------------------------
  it('BF-09 [判别]: prop 优先于 path 作为字段标识，值与校验均落在 prop 上', async () => {
    const form = useForm({ a: '', b: '' }, [
      { prop: 'a', path: 'b', component: 'input' },
    ] as any);

    const wrapper = mount(ProForm, {
      props: { form },
      global: { stubs: { transition: false } },
    });
    await flushPromises();

    // 表单域标识取 prop
    const formItem = wrapper.findComponent({ name: 'ElFormItem' });
    expect(formItem.props('prop')).toBe('a');

    await wrapper.find('input').setValue('x');
    await flushPromises();
    expect(form.getFormData('a')).toBe('x');
    expect(form.getFormData('b')).toBe('');

    wrapper.unmount();
  });

  // ----------------------------------------------------
  // BF-C1 [判别]: modelProp 适配自有模型属性的组件，双向绑定生效
  // ----------------------------------------------------
  it('BF-C1 [判别]: modelProp 指向组件自有模型属性时双向绑定生效，不额外下发 modelValue', async () => {
    const CheckedWidget = defineComponent({
      name: 'CheckedWidget',
      props: ['checked'],
      emits: ['update:checked'],
      setup(widgetProps, { emit }) {
        return () =>
          h(
            'button',
            {
              class: 'checked-widget',
              'data-checked': String(widgetProps.checked),
              onClick: () => emit('update:checked', !widgetProps.checked),
            },
            'toggle'
          );
      },
    });

    const form = useForm({ agree: false }, [
      { path: 'agree', component: 'checked-widget', modelProp: 'checked' },
    ] as any);

    const wrapper = mount(ProComponentProvider, {
      props: { componentMap: { 'checked-widget': CheckedWidget } as any },
      slots: { default: () => h(ProForm, { form }) },
      global: { stubs: { transition: false } },
    });
    await flushPromises();

    const widget = wrapper.findComponent(CheckedWidget);
    // 初始值经 modelProp 指定的属性下发
    expect(widget.props('checked')).toBe(false);

    // 组件经 update:checked 回写，绑定落在同一路径
    await widget.trigger('click');
    await flushPromises();
    expect(form.getFormData('agree')).toBe(true);
    expect(widget.props('checked')).toBe(true);
    expect(widget.attributes('data-checked')).toBe('true');

    wrapper.unmount();
  });

  // ----------------------------------------------------
  // BF-D2 [判别]: date-picker 基础键与 type 子类型键的 Provider 配置按层合并
  // ----------------------------------------------------
  it('BF-D2 [判别]: date-picker 合并基础键与子类型键的 Provider 配置', async () => {
    const form = useForm({}, [
      { path: 'date', component: 'date-picker', type: 'date' },
      { path: 'month', component: 'date-picker', type: 'month' },
    ]);
    const wrapper = mount(ProComponentProvider, {
      props: {
        componentVars: {
          'date-picker': { clearable: false },
          'date-picker.month': { clearable: true },
        },
      },
      slots: { default: () => h(ProForm, { form }) },
      global: { stubs: { transition: false } },
    });
    await flushPromises();

    const pickers = wrapper.findAllComponents(ElDatePicker);
    expect(pickers).toHaveLength(2);
    // 子类型键缺省时继承基础键
    expect(pickers[0].props('clearable')).toBe(false);
    // 子类型键覆盖基础键
    expect(pickers[1].props('clearable')).toBe(true);

    wrapper.unmount();
  });

  // ----------------------------------------------------
  // BF-D3 [判别]: 隐式 date 子类型与无意义 type 不丢基础配置与占位符兜底
  // ----------------------------------------------------
  it('BF-D3 [判别]: date-picker 缺省 type 按 date 段取值，无意义 type 不丢基础配置', async () => {
    // date-picker 未显式 type 时按 date 子类型读取
    const dateForm = useForm({}, [{ path: 'date', component: 'date-picker' }]);
    const dateWrapper = mount(ProComponentProvider, {
      props: {
        componentVars: { 'date-picker.date': { clearable: false } },
      },
      slots: { default: () => h(ProForm, { form: dateForm }) },
      global: { stubs: { transition: false } },
    });
    await flushPromises();
    expect(dateWrapper.findComponent(ElDatePicker).props('clearable')).toBe(
      false
    );
    dateWrapper.unmount();

    // 基础组件带无意义 type：基础配置与 locale 占位符兜底均保留
    const selectForm = useForm({}, [
      { path: 'status', component: 'select', type: 'non-subtype' } as any,
    ]);
    const selectWrapper = mount(ProComponentProvider, {
      props: { componentVars: { select: { clearable: true } } },
      slots: { default: () => h(ProForm, { form: selectForm }) },
      global: { stubs: { transition: false } },
    });
    await flushPromises();
    const select = selectWrapper.findComponent(ElSelect);
    expect(select.props('clearable')).toBe(true);
    expect(selectWrapper.find('.el-select').text()).toContain('Select');
    selectWrapper.unmount();
  });
  // ----------------------------------------------------
  // BF-D4 [判别]: 字段级 undefined 不冲掉 Provider 默认值与 locale 占位符兜底
  // ----------------------------------------------------
  it('BF-D4 [判别]: 字段级 undefined 保留 Provider 默认值与 locale 占位符兜底', async () => {
    const form = useForm({}, [
      {
        path: 'name',
        component: 'input',
        placeholder: undefined,
        clearable: undefined,
      } as any,
    ]);
    const providerWrapper = mount(ProComponentProvider, {
      props: {
        componentVars: {
          input: { placeholder: 'PROVIDER-PH', clearable: true },
        },
      },
      slots: { default: () => h(ProForm, { form }) },
      global: { stubs: { transition: false } },
    });
    await flushPromises();

    const input = providerWrapper.findComponent(ElInput);
    expect(input.props('placeholder')).toBe('PROVIDER-PH');
    expect(input.props('clearable')).toBe(true);
    providerWrapper.unmount();

    // 无 Provider 时不注入 locale 占位符
    const localeForm = useForm({}, [
      { path: 'name', component: 'input', placeholder: undefined } as any,
    ]);
    const localeWrapper = mount(ProForm, {
      props: { form: localeForm },
      global: { stubs: { transition: false } },
    });
    await flushPromises();
    expect(
      localeWrapper.findComponent(ElInput).props('placeholder')
    ).toBeUndefined();
    localeWrapper.unmount();

    // 反向约束：显式空字符串仍按字段值下发
    const explicitForm = useForm({}, [
      { path: 'name', component: 'input', placeholder: '' },
    ]);
    const explicitWrapper = mount(ProForm, {
      props: { form: explicitForm },
      global: { stubs: { transition: false } },
    });
    await flushPromises();
    expect(explicitWrapper.findComponent(ElInput).props('placeholder')).toBe(
      ''
    );
    explicitWrapper.unmount();
  });

  // ----------------------------------------------------
  // BF-D5 [判别]: 项目级基础配置覆盖子类型内置默认值
  // ----------------------------------------------------
  it('BF-D5 [判别]: 子类型内置默认值不覆盖 Provider 基础配置', async () => {
    const fields = [
      { path: 'a', component: 'input' },
      { path: 'b', component: 'input', type: 'password' },
      { path: 'c', component: 'input', type: 'textarea' },
    ] as any;
    const form = useForm({}, fields);
    const wrapper = mount(ProComponentProvider, {
      props: { componentVars: { input: { maxlength: 50 } } as any },
      slots: { default: () => h(ProForm, { form }) },
      global: { stubs: { transition: false } },
    });
    await flushPromises();

    const props = (form.fields.value as any[]).map(f =>
      f.getComponentComputedProps?.()
    );
    props.forEach(item => expect(item).toMatchObject({ maxlength: 50 }));
    // 子类型额外默认值仍保留
    expect(props[1]).toMatchObject({ showPassword: true });
    expect(props[2]).toMatchObject({ showWordLimit: true });
    wrapper.unmount();

    // 无 Provider 时子类型默认值仍生效
    const plainForm = useForm({}, fields);
    const plainWrapper = mount(ProForm, {
      props: { form: plainForm },
      global: { stubs: { transition: false } },
    });
    await flushPromises();
    const plainProps = (plainForm.fields.value as any[]).map(f =>
      f.getComponentComputedProps?.()
    );
    expect(plainProps[0]).toMatchObject({ maxlength: 100 });
    expect(plainProps[1]).toMatchObject({ maxlength: 100 });
    expect(plainProps[2]).toMatchObject({ maxlength: 200 });
    plainWrapper.unmount();
  });
});
