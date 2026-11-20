import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { mount, flushPromises } from '@vue/test-utils';
import { defineComponent, h, shallowRef, nextTick, ref } from 'vue';
import ProForm from '../src/components/form/components/ProForm/index.vue';
import ProComponentProvider from '../src/components/component-provider/components/index.vue';
import { useForm } from '../src/components/form/hooks/useForm';
import { Field as VanField, Form as VanForm } from '../src/shared/ui';
import { createBasicFields, createNestedFields } from './helpers/fixtures';
import { mountProForm } from './helpers/mount';

describe('ProForm 组件测试 (vant-pro)', () => {
  // ----------------------------------------------------
  // VP-A2 [判别]: fallbackForm
  // ----------------------------------------------------
  it('VP-A2 [判别]: 未传 form 时自建表单实例，下游 useForm(false) 可正常读写数据', async () => {
    const wrapper = mount(ProForm, {
      props: {},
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
      global: { stubs: { transition: false } },
    });

    await flushPromises();
    expect(wrapper.find('.inner-probe').text()).toBe('autoVal');
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // VP-B1 [判别]: Proxy 动态转发
  // ----------------------------------------------------
  it('VP-B1 [判别]: 运行期替换 :form prop 时，子组件读写始终代理至最新 form 实例', async () => {
    const form1 = useForm({ username: 'Alice' }, [
      { path: 'username', component: 'field' },
    ]);
    const form2 = useForm({ username: 'Bob' }, [
      { path: 'username', component: 'field' },
    ]);

    const currentFormRef = shallowRef(form1);

    const wrapper = mount(
      {
        setup() {
          return () => h(ProForm, { form: currentFormRef.value });
        },
      },
      {
        global: { stubs: { transition: false } },
      }
    );

    await flushPromises();
    const inputEl = wrapper.find('input');
    expect((inputEl.element as HTMLInputElement).value).toBe('Alice');

    // 运行期动态替换为 form2
    currentFormRef.value = form2;
    await nextTick();
    await flushPromises();

    const updatedInputEl = wrapper.find('input');
    expect((updatedInputEl.element as HTMLInputElement).value).toBe('Bob');
    expect(form2.formRef.value).toBeTruthy();
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // VP-B2 [判别]: 运行期 :form 置空时回退内部表单，不崩溃且可读写
  // ----------------------------------------------------
  it('VP-B2 [判别]: 运行期 :form 置空时回退内部表单实例，渲染不中断', async () => {
    const form1 = useForm({ username: 'Alice' }, [
      { path: 'username', component: 'field' },
    ]);

    const currentFormRef = shallowRef<any>(form1);

    const wrapper = mount(
      {
        setup() {
          return () => h(ProForm, { form: currentFormRef.value });
        },
      },
      {
        global: { stubs: { transition: false } },
      }
    );

    await flushPromises();
    expect((wrapper.find('input').element as HTMLInputElement).value).toBe(
      'Alice'
    );

    // 运行期置空 :form（条件清空表单场景）
    currentFormRef.value = undefined;
    await nextTick();
    await flushPromises();

    // 渲染不中断，子树以回退的内部表单渲染（回退表单字段列表为空）
    expect(wrapper.find('form').exists()).toBe(true);
    wrapper.unmount();
  });

  it('VP-B2b [判别]: :form 置空后，子组件经注入代理读写回退的内部表单', async () => {
    let probe: any;
    const ChildComponent = {
      setup() {
        probe = useForm(false);
        return () => h('div', { class: 'child-form' }, 'child');
      },
    };

    const form1 = useForm({ username: 'Alice' }, [
      { path: 'username', component: 'field' },
    ]);
    const currentFormRef = shallowRef<any>(form1);

    const wrapper = mount(
      {
        setup() {
          return () =>
            h(
              ProForm,
              { form: currentFormRef.value },
              { default: () => h(ChildComponent) }
            );
        },
      },
      {
        global: { stubs: { transition: false } },
      }
    );

    await flushPromises();
    expect(probe.getFormData('username')).toBe('Alice');

    currentFormRef.value = undefined;
    await nextTick();
    await flushPromises();

    // 回退内部表单：可写可读，且旧实例数据不被污染
    probe.setFormData('username', 'written-to-fallback');
    expect(probe.getFormData('username')).toBe('written-to-fallback');
    expect(form1.getFormData('username')).toBe('Alice');
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // VP-H1 [判别]: 嵌套路径
  // ----------------------------------------------------
  it('VP-H1 [判别]: 嵌套路径字段生成正确的点分字符串 name 属性', async () => {
    const { wrapper } = mountProForm({
      fields: createNestedFields(),
      initialData: {
        user: {
          name: 'Charlie',
          address: { city: 'Hangzhou' },
        },
      },
    });

    await flushPromises();
    const fields = wrapper.findAllComponents(VanField);
    expect(fields.length).toBe(2);
    expect(fields[0].props('name')).toBe('user.name');
    expect(fields[1].props('name')).toBe('user.address.city');
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // VP-01: 动态插槽自定义字段
  // ----------------------------------------------------
  it('VP-01: 支持通过以 path 命名的插槽自定义渲染字段', async () => {
    const { wrapper } = mountProForm({
      fields: [{ path: 'customField', component: 'field' }],
      slots: {
        customField: ({ value, onUpdateValue }: any) =>
          h('input', {
            class: 'custom-slot-input',
            value,
            onInput: (e: any) => onUpdateValue(e.target.value),
          }),
      },
    });

    await flushPromises();
    expect(wrapper.find('.custom-slot-input').exists()).toBe(true);
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // VP-02: 递归 fields
  // ----------------------------------------------------
  it('VP-02: 支持 fields 递归字段配置', async () => {
    const { wrapper } = mountProForm({
      fields: [
        {
          path: 'group',
          fields: [
            { path: 'group.child1', label: '子项1', component: 'field' },
            { path: 'group.child2', label: '子项2', component: 'field' },
          ],
        },
      ],
      initialData: { group: { child1: 'val1', child2: 'val2' } },
    });

    await flushPromises();
    const fields = wrapper.findAllComponents(VanField);
    expect(fields.length).toBe(2);
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // VP-03: disabled 传递
  // ----------------------------------------------------
  it('VP-03: ProForm 的 disabled 属性正确透传至底层 VanForm', async () => {
    const { wrapper } = mountProForm({
      fields: createBasicFields(),
      props: { disabled: true },
    });

    await flushPromises();
    const formComp = wrapper.findComponent(VanForm);
    expect(formComp.props('disabled')).toBe(true);
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // VP-F21 [判别]: 表单级 disabled 归一后下发字段控件，字段级配置优先
  // ----------------------------------------------------
  it('VP-F21 [判别]: ProForm 的 disabled 归一后下发字段控件，字段级配置优先', async () => {
    const form = useForm({ name: '', count: 5, free: '' }, [
      { path: 'name', label: '姓名', component: 'field' },
      { path: 'count', label: '数量', component: 'stepper' },
      { path: 'free', label: '自由', component: 'field', disabled: false },
    ]);

    const wrapper = mount(ProForm, {
      // 布尔属性形态：模板 `<ProForm disabled>` 编译为 disabled=""，同样归一为禁用
      props: { form },
      attrs: { disabled: '' },
      attachTo: document.body,
      global: { stubs: { transition: false } },
    });
    await flushPromises();

    const fieldDisabled = (index: number) =>
      wrapper.findAllComponents(VanField)[index].props('disabled');
    const stepperDisabled = () =>
      wrapper.findComponent({ name: 'VanStepper' }).props('disabled');

    // 判别点：禁用态到达字段控件自身（含 stepper 这类非 Field 控件），而非只停在 VanForm
    expect(wrapper.findComponent(VanForm).props('disabled')).toBe(true);
    expect(stepperDisabled()).toBe(true);
    expect(fieldDisabled(0)).toBe(true);
    expect(wrapper.find('.van-field--disabled').exists()).toBe(true);
    expect(wrapper.find('.van-stepper__minus--disabled').exists()).toBe(true);
    expect(wrapper.find('input').attributes('disabled')).toBeDefined();
    // 字段级 disabled: false 优先于表单级
    expect(fieldDisabled(2)).toBe(false);

    await wrapper.setProps({ disabled: false });
    await flushPromises();
    expect(stepperDisabled()).toBe(false);
    expect(fieldDisabled(0)).toBe(false);
    expect(wrapper.find('.van-field--disabled').exists()).toBe(false);
    expect(wrapper.find('.van-stepper__minus--disabled').exists()).toBe(false);
    expect(wrapper.find('input').attributes('disabled')).toBeUndefined();

    // 同名属性形态：宿主 Boolean prop 同样把 disabled="disabled" 视为禁用
    await wrapper.setProps({ disabled: 'disabled' } as any);
    await flushPromises();
    expect(stepperDisabled()).toBe(true);
    expect(fieldDisabled(0)).toBe(true);

    wrapper.unmount();
  });

  // ----------------------------------------------------
  // PF-U3 [判别]: 挂载后新增 disabled
  // ----------------------------------------------------
  it('PF-U3 [判别]: 挂载后新增 disabled 立即下发字段控件', async () => {
    const form = useForm({ name: '' }, [
      { path: 'name', label: '姓名', component: 'field' },
    ]);
    const wrapper = mount(ProForm, {
      props: { form },
      global: { stubs: { transition: false } },
    });
    await flushPromises();
    expect(wrapper.find('input').attributes('disabled')).toBeUndefined();

    await wrapper.setProps({ disabled: true } as any);
    await flushPromises();
    expect(wrapper.find('input').attributes('disabled')).toBeDefined();

    wrapper.unmount();
  });

  // ----------------------------------------------------
  // VP-F22 [判别]: Provider 注入的 pro-form.disabled 与显式属性同源下发字段
  // ----------------------------------------------------
  it('VP-F22 [判别]: Provider 注入的 pro-form.disabled 同样下发字段控件，显式属性优先', async () => {
    const form = useForm({ name: '', count: 5 }, [
      { path: 'name', label: '姓名', component: 'field' },
      { path: 'count', label: '数量', component: 'stepper' },
    ]);
    const mountInProvider = (explicitDisabled?: boolean) =>
      mount(
        defineComponent({
          setup: () => () =>
            h(
              ProComponentProvider,
              { componentVars: { 'pro-form': { disabled: true } } },
              {
                default: () =>
                  h(ProForm, {
                    form,
                    ...(explicitDisabled === undefined
                      ? {}
                      : { disabled: explicitDisabled }),
                  }),
              }
            ),
        }),
        { attachTo: document.body, global: { stubs: { transition: false } } }
      );

    // 判别点：Provider 注入的禁用值与显式属性同源，字段控件一并进入禁用态
    const wrapper = mountInProvider();
    await flushPromises();
    expect(wrapper.findComponent(VanForm).props('disabled')).toBe(true);
    expect(
      wrapper.findComponent({ name: 'VanStepper' }).props('disabled')
    ).toBe(true);
    expect(wrapper.findAllComponents(VanField)[0].props('disabled')).toBe(true);

    // 判别点：显式 disabled=false 覆盖 Provider 注入值，宿主 Form 与字段同步启用
    const overridden = mountInProvider(false);
    await flushPromises();
    expect(overridden.findComponent(VanForm).props('disabled')).toBe(false);
    expect(
      overridden.findComponent({ name: 'VanStepper' }).props('disabled')
    ).toBe(false);
    expect(overridden.findAllComponents(VanField)[0].props('disabled')).toBe(
      false
    );

    wrapper.unmount();
    overridden.unmount();
  });

  // ----------------------------------------------------
  // VP-F23 [判别]: 表单级 disabled 各形态的归一结果与宿主解析真值一致
  // ----------------------------------------------------
  it('VP-F23 [判别]: 表单级 disabled 的归一结果与宿主 Boolean prop 的解析真值逐形态一致', async () => {
    const forms: Array<[string, unknown]> = [
      ['disabled=""（裸属性）', ''],
      ['disabled="disabled"', 'disabled'],
      ['disabled="true"', 'true'],
      ['disabled="false"', 'false'],
      ['disabled="0"', '0'],
      [':disabled="true"', true],
      [':disabled="false"', false],
      [':disabled="0"', 0],
      [':disabled="null"', null],
    ];

    for (const [label, value] of forms) {
      const form = useForm({ name: '' }, [
        { path: 'name', label: '姓名', component: 'field' },
      ]);
      const wrapper = mount(ProForm, {
        props: { form },
        attrs: { disabled: value },
        global: { stubs: { transition: false } },
      });
      await flushPromises();

      // 判别点：宿主保留原值（字符串 'false' / '0' 亦为真），字段禁用态取同一真值
      const hostDisabled = !!wrapper.findComponent(VanForm).props('disabled');
      expect(
        wrapper.findAllComponents(VanField)[0].props('disabled'),
        `${label} 的字段禁用态与宿主解析结果不一致`
      ).toBe(hostDisabled);

      wrapper.unmount();
    }
  });

  // ----------------------------------------------------
  // VP-04: formRef 绑定
  // ----------------------------------------------------
  it('VP-04: form.formRef.value 正确绑定到底层 vant Form 实例', async () => {
    const { wrapper, form } = mountProForm({
      fields: createBasicFields(),
    });

    await flushPromises();
    expect(form.formRef.value).toBeTruthy();
    expect(wrapper.findComponent(VanForm).exists()).toBe(true);
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // VP-05: VanForm 属性透传
  // ----------------------------------------------------
  it('VP-05: 支持透传 VanForm 属性与触发事件', async () => {
    const { wrapper } = mountProForm({
      fields: [{ path: 'title', component: 'field' }],
      props: {
        labelWidth: '120px',
        inputAlign: 'center',
      },
    });

    await flushPromises();
    const vanForm = wrapper.findComponent(VanForm);
    expect(vanForm.props('labelWidth')).toBe('120px');
    expect(vanForm.props('inputAlign')).toBe('center');
    wrapper.unmount();
  });
  // ----------------------------------------------------
  // VP-C1 [判别]: 运行期动态增删字段插槽可被 BaseField 感知
  // ----------------------------------------------------
  it('VP-C1 [判别]: 父组件运行期增/删以 path 命名的插槽后，字段渲染随之前后切换', async () => {
    const form = useForm({}, [
      { path: 'kw', label: '关键词', component: 'field' },
    ]);
    const showSlot = ref(true);
    const Parent = defineComponent({
      setup() {
        return () =>
          h(
            ProForm,
            { form },
            {
              ...(showSlot.value
                ? {
                    kw: () => h('span', { class: 'kw-slot-on' }, 'SLOT-RENDER'),
                  }
                : {}),
            }
          );
      },
    });
    const wrapper = mount(Parent, {
      global: { stubs: { transition: false } },
    });
    await flushPromises();
    expect(wrapper.find('.kw-slot-on').exists()).toBe(true);

    // 运行期移除插槽：字段回退为内置组件渲染
    showSlot.value = false;
    await flushPromises();
    expect(wrapper.find('.kw-slot-on').exists()).toBe(false);
    expect(wrapper.find('input').exists()).toBe(true);

    // 运行期恢复插槽：字段再次切换为插槽渲染
    showSlot.value = true;
    await flushPromises();
    expect(wrapper.find('.kw-slot-on').exists()).toBe(true);
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // PF-D1 [判别]: data-* / aria-* 属性名保持原样下发宿主 Form
  // ----------------------------------------------------
  it('PF-D1 [判别]: data-*/aria-* 属性名保持原样下发宿主 Form', async () => {
    const form = useForm({ a: '' }, [
      { path: 'a', label: 'A', component: 'field' },
    ] as any);

    const wrapper = mount(ProForm as any, {
      props: { form },
      attrs: { 'data-testid': 'form-x', 'aria-label': '表单' },
      global: { stubs: { transition: false } },
    });
    await flushPromises();

    const formEl = wrapper.find('form');
    expect(formEl.exists()).toBe(true);
    expect(formEl.attributes('data-testid')).toBe('form-x');
    expect(formEl.attributes('aria-label')).toBe('表单');
    expect(formEl.attributes('datatestid')).toBeUndefined();
    expect(formEl.attributes('arialabel')).toBeUndefined();

    wrapper.unmount();
  });

  // ----------------------------------------------------
  // VP-V19 [判别]: 运行期替换 :form 实例触发整棵表单子树重挂载（formKey 契约）
  // ----------------------------------------------------
  it('VP-V19 [判别]: 运行期替换 :form 实例时表单子树重挂载，字段控件状态整体重置', async () => {
    let setupCount = 0;
    const CountingField = defineComponent({
      name: 'CountingField',
      props: { modelValue: { default: undefined } },
      setup(props) {
        setupCount++;
        return () =>
          h('input', { class: 'counting-field', value: props.modelValue });
      },
    });

    // 两个表单共用同一批字段对象：字段渲染 key 不随 :form 替换变化
    const sharedFields = [
      { path: 'username', component: CountingField as any },
    ] as any;

    const form1 = useForm({ username: 'Alice' }, sharedFields);
    const form2 = useForm({ username: 'Bob' }, sharedFields);

    const currentForm = shallowRef(form1);
    const wrapper = mount(
      {
        setup() {
          return () => h(ProForm, { form: currentForm.value });
        },
      },
      { global: { stubs: { transition: false } } }
    );

    await flushPromises();
    expect(setupCount).toBe(1);
    const inputBefore = wrapper.find('input.counting-field').element;
    expect((inputBefore as HTMLInputElement).value).toBe('Alice');

    // 运行期替换 :form 实例
    currentForm.value = form2;
    await nextTick();
    await flushPromises();

    // 判别点：字段控件随宿主表单重挂载（重新 setup），节点重建而非原位复用
    expect(setupCount).toBe(2);
    const inputAfter = wrapper.find('input.counting-field').element;
    expect(inputAfter).not.toBe(inputBefore);
    expect((inputAfter as HTMLInputElement).value).toBe('Bob');
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // PF-U1 [判别]: 显式 undefined 绑定不冲掉 Provider 注入
  // ----------------------------------------------------
  it('PF-U1 [判别]: 显式 :disabled="undefined" 保留下发的 Provider 注入值', async () => {
    const form = useForm({ name: '' }, [
      { path: 'name', label: '姓名', component: 'field' },
    ]);
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(
            ProComponentProvider,
            { componentVars: { 'pro-form': { disabled: true } } },
            {
              default: () =>
                h(ProForm, {
                  form,
                  // 判别的关键：绑定键存在但值为 undefined
                  disabled: undefined,
                }),
            }
          ),
      }),
      { attachTo: document.body, global: { stubs: { transition: false } } }
    );
    await flushPromises();

    // 判别点：未显式指定时该键不下发，Provider 注入的禁用态保持生效
    expect(wrapper.findComponent(VanForm).props('disabled')).toBe(true);
    expect(wrapper.findAllComponents(VanField)[0].props('disabled')).toBe(true);

    wrapper.unmount();
    document.body.innerHTML = '';
  });

  // ----------------------------------------------------
  // PF-A1 [判别]: 运行期替换 :form 后旧实例 formRef 清空，不悬挂在已卸载实例上
  // ----------------------------------------------------
  it('PF-A1 [判别]: 运行期替换 :form 后旧实例 formRef 清空，整树卸载后新实例同样清空', async () => {
    const formA = useForm({ name: '' }, [{ path: 'name', component: 'field' }]);
    const formB = useForm({ name: 'b' }, [
      { path: 'name', component: 'field' },
    ]);
    const current = ref<any>(formA);
    const Parent = defineComponent({
      setup: () => () => h(ProForm as any, { form: current.value }),
    });
    const wrapper = mount(Parent as any, {
      global: { stubs: { transition: false } },
    });
    await flushPromises();

    expect(formA.formRef.value).toBeTruthy();
    expect(formB.formRef.value).toBeFalsy();

    current.value = formB;
    await flushPromises();

    // 旧实例引用被清空，不再指向已卸载组件
    expect(formA.formRef.value).toBeFalsy();
    expect(formB.formRef.value).toBeTruthy();
    expect((formB.formRef.value as any)?.$?.isUnmounted).not.toBe(true);

    wrapper.unmount();
    await flushPromises();
    expect(formA.formRef.value).toBeFalsy();
    expect(formB.formRef.value).toBeFalsy();
  });
  // ----------------------------------------------------
  // PF-A5 [判别]: 以 path 命名的插槽经 v-bind="scoped" 透传后回写表单数据
  // ----------------------------------------------------
  it('PF-A5 [判别]: 以 path 命名的插槽经 v-bind="scoped" 透传后回写表单数据', async () => {
    const form = useForm({ name: 'old-name' }, [
      { path: 'name', label: '姓名', component: 'field' },
    ]);
    let scoped: any;
    const wrapper = mount(ProForm as any, {
      props: { form },
      slots: {
        // 等价于 <template #name="scoped"><van-field v-bind="scoped" /></template>
        name: (slotScope: any) => {
          scoped = slotScope;
          return h(VanField as any, { ...slotScope });
        },
      },
      attachTo: document.body,
    });
    await flushPromises();

    // 作用域键：字段标识与禁用状态随插槽下发
    expect(scoped.path).toBe('name');
    expect(Object.prototype.hasOwnProperty.call(scoped, 'disabled')).toBe(true);

    const input = wrapper.find('input');
    expect((input.element as HTMLInputElement).value).toBe('old-name');
    await input.setValue('new-name');
    await flushPromises();
    expect(form.getFormData('name')).toBe('new-name');
    wrapper.unmount();
    document.body.innerHTML = '';
  });
  // ----------------------------------------------------
  // PF-A6 [判别]: 插槽作用域透传 Provider 控件默认值与 valueFormatter.get
  // ----------------------------------------------------
  it('PF-A6 [判别]: 插槽作用域透传 Provider 控件默认值与 valueFormatter.get', async () => {
    const form = useForm({ name: 'old-name' }, [
      {
        path: 'name',
        label: '姓名',
        component: 'field',
        valueFormatter: { get: (val: any) => `G:${val}` },
      },
    ]);
    let scoped: any;
    const wrapper = mount(ProComponentProvider as any, {
      props: {
        componentVars: { field: { placeholder: 'PROVIDER-PH' } },
      },
      slots: {
        default: () =>
          h(
            ProForm as any,
            { form },
            {
              name: (slotScope: any) => {
                scoped = slotScope;
                return h(VanField as any, { ...slotScope });
              },
            }
          ),
      },
      global: { stubs: { transition: false } },
    });
    await flushPromises();

    // Provider 的控件默认值经合并后进入插槽作用域
    expect(scoped.placeholder).toBe('PROVIDER-PH');
    // 作用域取值已应用 valueFormatter.get
    expect(scoped.modelValue).toBe('G:old-name');
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // PF-A7 [判别]: JSDoc 与组件文档的插槽示例统一为作用域整体透传
  // ----------------------------------------------------
  it('PF-A7 [判别]: JSDoc 与组件文档的插槽示例统一为作用域整体透传', () => {
    const componentSrc = readFileSync(
      resolve(__dirname, '../src/components/form/components/ProForm/index.vue'),
      'utf-8'
    );
    const docSrc = readFileSync(
      resolve(__dirname, '../../../docs/vant-pro/components/pro-form/index.md'),
      'utf-8'
    );

    // 示例：作用域整体透传，控件自身的 v-model 完成回写
    expect(componentSrc).toContain('<van-field v-bind="scoped" />');
    expect(docSrc).toContain('<van-field v-bind="scoped" />');
    expect(docSrc).toContain('## 插槽');

    // 文档表格的回写通道键名与本包默认 modelProp 一致
    expect(docSrc).toContain('| `onUpdate:modelValue` |');
    expect(docSrc).not.toContain('| `onUpdate:value` |');
  });

  // ----------------------------------------------------
  // VP-A60 [判别]: pro-form 默认 validateFirst
  // ----------------------------------------------------
  it('VP-A60 [判别]: ProForm 默认向宿主 Form 下发 validateFirst', async () => {
    const { wrapper } = mountProForm({
      initialData: { name: '' },
      fields: [{ path: 'name', component: 'field' }],
    });
    await flushPromises();

    expect(wrapper.findComponent(VanForm).props('validateFirst')).toBe(true);
    wrapper.unmount();
  });
});
