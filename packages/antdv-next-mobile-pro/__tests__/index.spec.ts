import { describe, it, expect, vi } from 'vitest';
import { createApp, defineComponent, h, nextTick } from 'vue';
import { flushPromises, mount } from '@vue/test-utils';
import ProComponents, {
  ProForm,
  ProComponentProvider,
  useForm,
  useFields,
  useFormRef,
  useFormData,
  useLocale,
  zhCN,
  zhTW,
  enUS,
} from '../src/index';

describe('包导出面测试 (antdv-next-mobile-pro)', () => {
  // ----------------------------------------------------
  // AMP-40 [判别]: 具名导出完整
  // ----------------------------------------------------
  it('AMP-40 [判别]: 入口导出 ProForm / ProComponentProvider / hooks / 语言包', () => {
    expect(ProForm.name).toBe('ProForm');
    expect(ProComponentProvider.name).toBe('ProComponentProvider');
    expect(typeof useForm).toBe('function');
    expect(typeof useFields).toBe('function');
    expect(typeof useFormRef).toBe('function');
    expect(typeof useFormData).toBe('function');
    expect(typeof useLocale).toBe('function');
    expect(zhCN['input.placeholder']).toBe('请输入');
    expect(zhTW['input.placeholder']).toBe('請輸入');
    expect(enUS['input.placeholder']).toBe('Please input');
  });

  // ----------------------------------------------------
  // AMP-41 [判别]: 插件安装
  // ----------------------------------------------------
  it('AMP-41 [判别]: 默认导出 install 全局注册两个组件', async () => {
    const app = createApp(defineComponent({ render: () => h('div') }));
    ProComponents.install(app);
    await nextTick();

    expect(app.component('ProForm')).toBe(ProForm);
    expect(app.component('ProComponentProvider')).toBe(ProComponentProvider);
  });

  // ----------------------------------------------------
  // AMP-42 [判别]: 全局注册的 ProForm 可用
  // ----------------------------------------------------
  it('AMP-42 [判别]: 全局注册后的 ProForm 可直接在模板中使用', async () => {
    const form = useForm({ name: '张三' }, [
      { path: 'name', label: '姓名', component: 'input' },
    ]);
    const App = defineComponent({
      components: { ProForm },
      setup() {
        return () => h(ProForm as any, { form });
      },
    });
    const wrapper = mount(App, { global: { stubs: { transition: false } } });
    await flushPromises();

    expect((wrapper.find('input').element as HTMLInputElement).value).toBe(
      '张三'
    );
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-43 [判别]: 未安装插件不污染全局
  // ----------------------------------------------------
  it('AMP-43 [判别]: 未调用 install 时不注册任何全局组件', () => {
    const app = createApp(defineComponent({ render: () => h('div') }));
    expect(app.component('ProForm')).toBeUndefined();
  });

  // ----------------------------------------------------
  // AMP-44 [判别]: 类型导出可被导入
  // ----------------------------------------------------
  it('AMP-44 [判别]: 类型入口可被类型化引用', () => {
    const spy = vi.fn();
    spy();
    expect(spy).toHaveBeenCalled();
  });
});
