import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineComponent, h, ref } from 'vue';
import { mount } from '@vue/test-utils';
import ProForm from '../src/components/form/components/ProForm/index.vue';
import { useForm } from '../src/components/form/hooks/useForm';
import { flushPromises, mountProForm } from './helpers/mount';
import { createBasicFields, createNestedFields } from './helpers/fixtures';
import { Form, FormItem, Input, Row } from 'ant-design-vue';
import ProComponentProvider from '../src/components/component-provider/components/index.vue';

describe('ProForm 组件测试', () => {
  // ----------------------------------------------------
  // PF-A2 [判别]: 未传 form prop 挂载时，内部自建表单实例
  // ----------------------------------------------------
  it('PF-A2 [判别]: 未传 form 时自建表单实例，下游 useForm(false) 可正常读写数据', async () => {
    let childForm: any;
    const ChildComponent = defineComponent({
      setup() {
        childForm = useForm(false);
        return () => h('div', { class: 'child-form' }, 'child');
      },
    });

    const wrapper = mount(ProForm, {
      slots: {
        default: () => h(ChildComponent),
      },
    });

    expect(childForm).toBeDefined();
    expect(typeof childForm.getFormData).toBe('function');

    // 验证写入和读取在自建 store 中正常生效
    childForm.setFormData('testKey', 'hello-auto-form');
    expect(childForm.getFormData('testKey')).toBe('hello-auto-form');
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // PF-B1 [判别]: 运行期替换 :form 实例，子组件通过 Proxy 动态代理响应新实例
  // ----------------------------------------------------
  it('PF-B1 [判别]: 运行期替换 :form prop 时，子组件读写始终代理至最新 form 实例', async () => {
    const form1 = useForm({ username: 'user-one' }, [
      { path: 'username', component: 'input' },
    ]);
    const form2 = useForm({ username: 'user-two' }, [
      { path: 'username', component: 'input' },
    ]);

    const activeForm = ref<any>(form1);

    const Parent = defineComponent({
      setup() {
        return () => h(ProForm, { form: activeForm.value });
      },
    });

    const wrapper = mount(Parent, {
      global: {
        stubs: {
          transition: false,
        },
      },
    });
    await flushPromises();

    const inputEl1 = wrapper.find('input');
    expect((inputEl1.element as HTMLInputElement).value).toBe('user-one');

    // 运行期响应式替换为 form2
    activeForm.value = form2;
    await flushPromises();

    const inputEl2 = wrapper.find('input');
    expect((inputEl2.element as HTMLInputElement).value).toBe('user-two');

    // 向新实例写数据，验证旧实例不受影响
    form2.setFormData('username', 'user-two-updated');
    await flushPromises();
    expect((wrapper.find('input').element as HTMLInputElement).value).toBe(
      'user-two-updated'
    );
    expect(form1.getFormData('username')).toBe('user-one');
    // 验证新实例成功绑定底层 FormInstance
    expect(form2.formRef.value).toBeTruthy();
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // PF-B2 [判别]: 运行期 :form 置空时回退内部表单，不崩溃且可读写
  // ----------------------------------------------------
  it('PF-B2 [判别]: 运行期 :form 置空时回退内部表单实例，渲染不中断', async () => {
    const form1 = useForm({ username: 'user-one' }, [
      { path: 'username', component: 'input' },
    ]);

    const activeForm = ref<any>(form1);

    const Parent = defineComponent({
      setup() {
        return () => h(ProForm, { form: activeForm.value });
      },
    });

    const wrapper = mount(Parent, {
      global: {
        stubs: {
          transition: false,
        },
      },
    });
    await flushPromises();
    expect((wrapper.find('input').element as HTMLInputElement).value).toBe(
      'user-one'
    );

    // 运行期置空 :form（条件清空表单场景）
    activeForm.value = undefined;
    await flushPromises();

    // 渲染不中断，子树以回退的内部表单渲染（回退表单字段列表为空）
    expect(wrapper.find('form').exists()).toBe(true);
    wrapper.unmount();
  });

  it('PF-B2b [判别]: :form 置空后，子组件经注入代理读写回退的内部表单', async () => {
    let probe: any;
    const ChildComponent = defineComponent({
      setup() {
        probe = useForm(false);
        return () => h('div', { class: 'child-form' }, 'child');
      },
    });

    const form1 = useForm({ username: 'user-one' }, [
      { path: 'username', component: 'input' },
    ]);
    const activeForm = ref<any>(form1);

    const Parent = defineComponent({
      setup() {
        return () =>
          h(
            ProForm,
            { form: activeForm.value },
            { default: () => h(ChildComponent) }
          );
      },
    });

    const wrapper = mount(Parent, {
      global: {
        stubs: {
          transition: false,
        },
      },
    });
    await flushPromises();
    expect(probe.getFormData('username')).toBe('user-one');

    activeForm.value = undefined;
    await flushPromises();

    // 回退内部表单：可写可读，且旧实例数据不被污染
    probe.setFormData('username', 'written-to-fallback');
    expect(probe.getFormData('username')).toBe('written-to-fallback');
    expect(form1.getFormData('username')).toBe('user-one');
    wrapper.unmount();
  });

  it('PF-H1 [判别]: 嵌套路径字段生成正确的段数组 name 属性', async () => {
    const { wrapper } = mountProForm({
      fields: createNestedFields(),
      initialData: { user: { name: '张三', address: { city: '北京' } } },
    });

    await flushPromises();
    const formItems = wrapper.findAllComponents(FormItem);
    expect(formItems.length).toBe(2);

    // 断言 FormItem 的 name prop 被转换为段数组
    expect(formItems[0].props('name')).toEqual(['user', 'name']);
    expect(formItems[1].props('name')).toEqual(['user', 'address', 'city']);
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // PF-01: 动态插槽 teleport
  // ----------------------------------------------------
  it('PF-01: 支持通过以 path 命名的插槽自定义渲染字段', async () => {
    const { wrapper } = mountProForm({
      fields: [{ path: 'customField', label: '自定义' }],
      slots: {
        customField: (slotProps: any) =>
          h('span', { class: 'custom-slot-content' }, `Slot:${slotProps.path}`),
      },
    });

    await flushPromises();
    const slotEl = wrapper.find('.custom-slot-content');
    expect(slotEl.exists()).toBe(true);
    expect(slotEl.text()).toBe('Slot:customField');
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // PF-02: 嵌套字段递归渲染
  // ----------------------------------------------------
  it('PF-02: 支持 fields 递归字段配置', async () => {
    const { wrapper } = mountProForm({
      fields: [
        {
          path: 'group',
          label: '分组',
          fields: [
            { path: 'group.child1', label: '子项1', component: 'input' },
            { path: 'group.child2', label: '子项2', component: 'input' },
          ],
        },
      ],
    });

    await flushPromises();
    const inputs = wrapper.findAll('input');
    expect(inputs.length).toBe(2);
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // PF-03: disabled 传递
  // ----------------------------------------------------
  it('PF-03: ProForm 的 :disabled prop 正确传递至子组件', async () => {
    const { wrapper } = mountProForm({
      fields: createBasicFields(),
      props: { disabled: true },
    });

    await flushPromises();
    const inputComp = wrapper.findComponent(Input);
    expect(inputComp.props('disabled')).toBe(true);
    wrapper.unmount();
  });

  it('PF-03b [判别]: 嵌套分组字段继承表单级 disabled', async () => {
    const { wrapper } = mountProForm({
      fields: [
        {
          path: 'group',
          label: '分组',
          fields: [{ path: 'group.name', label: '姓名', component: 'input' }],
        },
      ],
      props: { disabled: true },
    });

    await flushPromises();
    expect(wrapper.findComponent(Input).props('disabled')).toBe(true);
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // PF-U3 [判别]: 挂载后新增 disabled
  // ----------------------------------------------------
  it('PF-U3 [判别]: 挂载后新增 disabled 立即下发子控件', async () => {
    const { wrapper } = mountProForm({ fields: createBasicFields() });
    await flushPromises();
    expect(wrapper.findComponent(Input).props('disabled')).toBeFalsy();

    await wrapper.setProps({ disabled: true } as any);
    await flushPromises();
    expect(wrapper.findComponent(Input).props('disabled')).toBe(true);

    wrapper.unmount();
  });

  // ----------------------------------------------------
  // PF-04: formRef 绑定
  // ----------------------------------------------------
  it('PF-04: form.formRef.value 正确绑定到底层 antd Form 实例', async () => {
    const form = useForm({}, createBasicFields());
    const { wrapper } = mountProForm({ form });

    await flushPromises();
    expect(form.formRef.value).toBeDefined();
    expect(typeof (form.formRef.value as any)?.validate).toBe('function');
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // PF-05: 提交/重置与 AForm 属性透传
  // ----------------------------------------------------
  it('PF-05: 支持透传 AForm 属性与触发事件', async () => {
    const onFinish = vi.fn();
    const form = useForm({ title: 'PF-05-标题' }, [
      { path: 'title', label: '标题', component: 'input' },
    ]);
    const { wrapper } = mountProForm({
      form,
      props: {
        layout: 'inline',
        onFinish,
      },
    });

    await flushPromises();
    const formComp = wrapper.find('.pro-form');
    expect(formComp.classes()).toContain('ant-form-inline');

    // 判别点：真实提交经 AForm 校验后把 finish 事件与表单值回放给调用方监听器
    await formComp.trigger('submit');
    await flushPromises();
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish.mock.calls[0][0]).toMatchObject({ title: 'PF-05-标题' });
    wrapper.unmount();
  });
  // ----------------------------------------------------
  // PF-C1 [判别]: 运行期动态增删字段插槽可被 BaseField 感知
  // ----------------------------------------------------
  it('PF-C1 [判别]: 父组件运行期增/删以 path 命名的插槽后，字段渲染随之前后切换', async () => {
    const form = useForm({}, [
      { path: 'kw', label: '关键词', component: 'input' },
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
      { path: 'a', label: 'A', component: 'input' },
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
  // PF-U1 [判别]: 显式 undefined 绑定不冲掉 Provider 注入
  // ----------------------------------------------------
  it('PF-U1 [判别]: 显式 :disabled="undefined" 保留下发的 Provider 注入值', async () => {
    const form = useForm({ name: '' }, [
      { path: 'name', label: '姓名', component: 'input' },
    ]);
    const wrapper = mount(ProComponentProvider as any, {
      props: { componentVars: { 'pro-form': { disabled: true } } },
      slots: {
        default: () =>
          h(ProForm, {
            form,
            // 判别的关键：绑定键存在但值为 undefined
            disabled: undefined,
          }),
      },
      global: { stubs: { transition: false } },
    });
    await flushPromises();

    // 判别点：未显式指定时该键不下发，Provider 注入的禁用态保持生效
    expect(wrapper.findComponent(Form).props('disabled')).toBe(true);
    expect(wrapper.find('input').attributes('disabled')).toBeDefined();

    wrapper.unmount();
  });

  // ----------------------------------------------------
  // PF-U5 [判别]: 未传 grid 且无 Provider 配置时默认关闭网格
  // ----------------------------------------------------
  it('PF-U5 [判别]: 未传 grid 时默认不启用网格布局', async () => {
    const form = useForm({ name: '' }, [
      { path: 'name', label: '姓名', component: 'input', span: 12 },
    ] as any);
    const wrapper = mount(ProForm, {
      props: { form },
      global: { stubs: { transition: false } },
    });
    await flushPromises();
    expect(wrapper.find('.ant-col-12').exists()).toBe(false);
    expect(wrapper.findComponent(Input).exists()).toBe(true);
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // PF-U6 [判别]: grid:true 时使用内置默认栅格间距
  // ----------------------------------------------------
  it('PF-U6 [判别]: grid:true 使用内置默认 gutter', async () => {
    const form = useForm({ name: '' }, [
      { path: 'name', label: '姓名', component: 'input', span: 12 },
    ] as any);
    const wrapper = mount(ProForm, {
      props: { form, grid: true },
      global: { stubs: { transition: false } },
    });
    await flushPromises();
    expect(wrapper.find('.ant-col-12').exists()).toBe(true);
    expect(wrapper.findComponent(Row).props('gutter')).toEqual({
      xs: 8,
      sm: 16,
      md: 16,
      lg: 24,
    });
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // PF-U2 [判别]: Provider 的 grid 只提供启用时的参数，不单独开启网格
  // ----------------------------------------------------
  it('PF-U2 [判别]: Provider grid 仅配置参数，不单独开启网格', async () => {
    const form = useForm({ name: '' }, [
      { path: 'name', label: '姓名', component: 'input', span: 12 },
    ] as any);
    const mountInProvider = (grid?: boolean) =>
      mount(ProComponentProvider as any, {
        props: { componentVars: { 'pro-form': { grid: { gutter: 24 } } } },
        slots: {
          default: () =>
            h(ProForm, {
              form,
              ...(grid === undefined ? {} : { grid }),
            } as any),
        },
        global: { stubs: { transition: false } },
      });

    // 未传 grid：Provider 参数不构成开启开关
    const wrapper = mountInProvider();
    await flushPromises();
    expect(wrapper.find('.ant-col-12').exists()).toBe(false);
    wrapper.unmount();

    // grid:true：开启网格，并采用 Provider 提供的 gutter
    const enabled = mountInProvider(true);
    await flushPromises();
    expect(enabled.find('.ant-col-12').exists()).toBe(true);
    expect(enabled.findComponent(Row).props('gutter')).toEqual(24);
    enabled.unmount();

    // 显式 grid=false：关闭网格
    const disabled = mountInProvider(false);
    await flushPromises();
    expect(disabled.find('.ant-col-12').exists()).toBe(false);
    disabled.unmount();
  });

  // ----------------------------------------------------
  // PF-S1 [判别]: 插槽内容响应式更新与 key 增删均生效
  // ----------------------------------------------------
  it('PF-S1 [判别]: 插槽内容响应式更新与 key 增删均生效', async () => {
    const form = useForm({ f1: '', f2: '' }, [
      { path: 'f1', component: 'input' },
      { path: 'f2', component: 'input' },
    ]);
    const extra = ref('extra-1');
    const fieldLabel = ref('slot-1');
    const showSlot = ref(true);

    const Wrapper = defineComponent({
      setup() {
        return () => {
          const fieldSlot = () =>
            h('span', { class: 'field-slot' }, fieldLabel.value);
          return h(
            ProForm,
            { form },
            {
              default: () => h('span', { class: 'extra-content' }, extra.value),
              ...(showSlot.value ? { f1: fieldSlot } : {}),
            }
          );
        };
      },
    });

    const wrapper = mount(Wrapper, {
      global: { stubs: { transition: false } },
    });
    await flushPromises();
    expect(wrapper.find('.field-slot').text()).toBe('slot-1');

    // default 插槽内容更新后页面仍正常
    extra.value = 'extra-2';
    await flushPromises();
    expect(wrapper.find('.extra-content').text()).toBe('extra-2');

    // 字段插槽内容自身的响应式变化：沿用原插槽函数也能更新
    fieldLabel.value = 'slot-2';
    await flushPromises();
    expect(wrapper.find('.field-slot').text()).toBe('slot-2');

    // 插槽 key 增删：刷新注入引用并切换插槽/内置控件
    showSlot.value = false;
    await flushPromises();
    expect(wrapper.find('.field-slot').exists()).toBe(false);

    showSlot.value = true;
    await flushPromises();
    expect(wrapper.find('.field-slot').exists()).toBe(true);

    wrapper.unmount();
  });

  // ----------------------------------------------------
  // PF-A1 [判别]: 运行期替换 :form 后旧实例 formRef 清空，不悬挂在已卸载实例上
  // ----------------------------------------------------
  it('PF-A1 [判别]: 运行期替换 :form 后旧实例 formRef 清空，整树卸载后新实例同样清空', async () => {
    const formA = useForm({ name: '' }, [{ path: 'name', component: 'input' }]);
    const formB = useForm({ name: 'b' }, [
      { path: 'name', component: 'input' },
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
      { path: 'name', label: '姓名', component: 'input' },
    ]);
    let scoped: any;
    const wrapper = mount(ProForm as any, {
      props: { form },
      slots: {
        // 等价于 <template #name="scoped"><a-input v-bind="scoped" /></template>
        name: (slotScope: any) => {
          scoped = slotScope;
          return h(Input as any, { ...slotScope });
        },
      },
      global: { stubs: { transition: false } },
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
  });
  // ----------------------------------------------------
  // PF-A6 [判别]: 插槽作用域透传 Provider 控件默认值与 valueFormatter.get
  // ----------------------------------------------------
  it('PF-A6 [判别]: 插槽作用域透传 Provider 控件默认值与 valueFormatter.get', async () => {
    const form = useForm({ name: 'old-name' }, [
      {
        path: 'name',
        label: '姓名',
        component: 'input',
        valueFormatter: { get: (val: any) => `G:${val}` },
      },
    ]);
    let scoped: any;
    const wrapper = mount(ProComponentProvider as any, {
      props: {
        componentVars: { input: { placeholder: 'PROVIDER-PH' } },
      },
      slots: {
        default: () =>
          h(
            ProForm as any,
            { form },
            {
              name: (slotScope: any) => {
                scoped = slotScope;
                return h(Input as any, { ...slotScope });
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
    expect(scoped.value).toBe('G:old-name');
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
      resolve(
        __dirname,
        '../../../docs/antd-vue-pro/components/pro-form/index.md'
      ),
      'utf-8'
    );

    // 示例：作用域整体透传，控件自身的 v-model 完成回写
    expect(componentSrc).toContain('<a-input v-bind="scoped" />');
    expect(docSrc).toContain('<a-input v-bind="scoped" />');
    expect(docSrc).toContain('## 插槽');

    // 文档表格的回写通道键名与本包默认 modelProp 一致
    expect(docSrc).toContain('| `onUpdate:value` |');
    expect(docSrc).not.toContain('| `onUpdate:modelValue` |');
  });
});
