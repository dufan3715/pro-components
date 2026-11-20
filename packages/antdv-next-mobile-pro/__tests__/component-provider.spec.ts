import { describe, it, expect } from 'vitest';
import { defineComponent, h } from 'vue';
import { flushPromises, mount } from '@vue/test-utils';
import enUS from '@antdv-next/mobile/locale/en_US';
import { ConfigProvider } from '@antdv-next/mobile';
import ProComponentProvider from '../src/components/component-provider/components/index.vue';
import ProForm from '../src/components/form/components/ProForm/index.vue';
import { useForm } from '../src/components/form/hooks/useForm';
import type { Field } from '../src/components/form/types';

const mountWithProvider = (
  providerProps: Record<string, any>,
  form: any,
  extra?: { outerProviderProps?: Record<string, any> }
) => {
  const provider = (props: Record<string, any>, inner: () => any) =>
    h(ProComponentProvider as any, props, { default: inner });
  const body = () => provider(providerProps, () => h(ProForm as any, { form }));
  return mount(
    defineComponent({
      setup() {
        return () =>
          extra?.outerProviderProps
            ? provider(extra.outerProviderProps, body)
            : body();
      },
    }),
    { global: { stubs: { transition: false } } }
  );
};

describe('ProComponentProvider 测试 (antdv-next-mobile-pro)', () => {
  // ----------------------------------------------------
  // AMP-30 [判别]: componentVars 内置默认值合并
  // ----------------------------------------------------
  it('AMP-30 [判别]: componentVars 与内置默认值合并后注入控件', async () => {
    const fields: Field[] = [{ path: 'a', label: 'A', component: 'input' }];
    const form = useForm({ a: '' }, fields);
    const wrapper = mountWithProvider(
      { componentVars: { input: { allowClear: false } } },
      form
    );
    await flushPromises();

    expect(fields[0].getComponentComputedProps?.()).toMatchObject({
      // 内置默认 maxlength 保留
      maxlength: 100,
      // 项目配置覆盖内置 allowClear
      allowClear: false,
    });
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-31 [判别]: 嵌套 Provider 逐属性合并
  // ----------------------------------------------------
  it('AMP-31 [判别]: 嵌套 Provider 对同名组件逐属性浅合并，内层覆盖外层', async () => {
    const fields: Field[] = [{ path: 'a', label: 'A', component: 'input' }];
    const form = useForm({ a: '' }, fields);
    const wrapper = mountWithProvider(
      { componentVars: { input: { maxlength: 20 } } },
      form,
      {
        outerProviderProps: {
          componentVars: { input: { maxlength: 50, allowClear: false } },
        },
      }
    );
    await flushPromises();

    expect(fields[0].getComponentComputedProps?.()).toMatchObject({
      maxlength: 20,
      allowClear: false,
    });
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-32 [判别]: componentMap 覆盖内置组件
  // ----------------------------------------------------
  it('AMP-32 [判别]: componentMap 覆盖内置组件渲染，控件接收 value 与 path', async () => {
    const CustomInput = defineComponent({
      props: {
        value: { type: String, default: '' },
        path: { type: String, default: '' },
        maxlength: { type: Number, default: 0 },
      },
      emits: ['update:value'],
      setup(props) {
        return () =>
          h(
            'div',
            { class: 'mapped-input' },
            `${props.path}=${props.value};${props.maxlength}`
          );
      },
    });
    const fields: Field[] = [{ path: 'a', label: 'A', component: 'input' }];
    const form = useForm({ a: 'v' }, fields);
    const wrapper = mountWithProvider(
      {
        componentMap: { input: CustomInput },
        componentVars: { input: { maxlength: 7 } },
      },
      form
    );
    await flushPromises();

    expect(wrapper.find('.mapped-input').text()).toBe('a=v;7');
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-33 [判别]: locale 覆盖文案
  // ----------------------------------------------------
  it('AMP-33 [判别]: locale 覆盖表单占位符文案', async () => {
    const fields: Field[] = [{ path: 'a', label: 'A', component: 'input' }];
    const form = useForm({ a: '' }, fields);
    const wrapper = mountWithProvider(
      { locale: { 'input.placeholder': '请填写内容' } },
      form
    );
    await flushPromises();

    expect(fields[0].getComponentComputedProps?.()).toMatchObject({
      placeholder: '请填写内容',
    });
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-34 [判别]: 宿主 locale 切换
  // ----------------------------------------------------
  it('AMP-34 [判别]: 跟随宿主 ConfigProvider 的 locale 切换占位符语言', async () => {
    const fields: Field[] = [{ path: 'a', label: 'A', component: 'input' }];
    const form = useForm({ a: '' }, fields);
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              ConfigProvider as any,
              { locale: enUS },
              {
                default: () =>
                  h(ProComponentProvider as any, null, {
                    default: () => h(ProForm as any, { form }),
                  }),
              }
            );
        },
      }),
      { global: { stubs: { transition: false } } }
    );
    await flushPromises();

    expect(fields[0].getComponentComputedProps?.()).toMatchObject({
      placeholder: 'Please enter',
    });
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-35 [判别]: pro-form 不可注入键
  // ----------------------------------------------------
  it('AMP-35 [判别]: pro-form 的 model 不接受组件级注入，数据来自表单实例', async () => {
    const fields: Field[] = [{ path: 'a', label: 'A', component: 'input' }];
    const form = useForm({ a: 'instance' }, fields);
    const wrapper = mountWithProvider(
      { componentVars: { 'pro-form': { model: { a: 'injected' } } } },
      form
    );
    await flushPromises();

    expect((wrapper.find('input').element as HTMLInputElement).value).toBe(
      'instance'
    );
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-36 [判别]: 自定义组件 key 的 componentVars
  // ----------------------------------------------------
  it('AMP-36 [判别]: 内置集合之外的自定义组件 key 同样可注入默认属性', async () => {
    const CustomControl = defineComponent({
      props: {
        value: { type: String, default: '' },
        maxlength: { type: Number, default: 0 },
      },
      emits: ['update:value'],
      setup(props) {
        return () =>
          h('div', { class: 'custom-vars' }, String(props.maxlength));
      },
    });
    const fields: Field[] = [
      { path: 'a', label: 'A', component: 'my-control' as any },
    ];
    const form = useForm({ a: '' }, fields);
    const wrapper = mountWithProvider(
      {
        componentMap: { 'my-control': CustomControl },
        componentVars: { 'my-control': { maxlength: 12 } },
      },
      form
    );
    await flushPromises();

    expect(wrapper.find('.custom-vars').text()).toBe('12');
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-37 [判别]: pro-form-item 默认属性
  // ----------------------------------------------------
  it('AMP-37 [判别]: pro-form-item 默认属性下发给宿主 FormItem', async () => {
    const fields: Field[] = [{ path: 'a', label: 'A', component: 'input' }];
    const form = useForm({ a: '' }, fields);
    const wrapper = mountWithProvider(
      { componentVars: { 'pro-form-item': { labelWidth: '120px' } } },
      form
    );
    await flushPromises();

    const label = wrapper.find('.am-form-item-label');
    expect(label.attributes('style')).toContain('width: 120px');
    expect(fields[0].getFormItemComputedProps?.()).toMatchObject({
      labelWidth: '120px',
      validateFirst: true,
    });
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-38 [判别]: 未包裹 Provider 时使用内置默认值
  // ----------------------------------------------------
  it('AMP-38 [判别]: 未包裹 Provider 时控件取内置默认值', async () => {
    const fields: Field[] = [{ path: 'a', label: 'A', component: 'input' }];
    const form = useForm({ a: '' }, fields);
    const wrapper = mount(
      defineComponent({
        setup() {
          return () => h(ProForm as any, { form });
        },
      }),
      { global: { stubs: { transition: false } } }
    );
    await flushPromises();

    expect(fields[0].getComponentComputedProps?.()).toMatchObject({
      maxlength: 100,
      allowClear: true,
    });
    wrapper.unmount();
  });
});
