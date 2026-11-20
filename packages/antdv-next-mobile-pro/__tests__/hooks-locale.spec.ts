import { describe, it, expect } from 'vitest';
import { defineComponent, h } from 'vue';
import { flushPromises, mount } from '@vue/test-utils';
import enUS from '@antdv-next/mobile/locale/en_US';
import { ConfigProvider } from '@antdv-next/mobile';
import ProComponentProvider from '../src/components/component-provider/components/index.vue';
import ProForm from '../src/components/form/components/ProForm/index.vue';
import { useForm, useFields, useFormRef } from '../src/components/form/hooks';
import { useLocale } from '../src/locale';

describe('Hooks 与 locale 测试 (antdv-next-mobile-pro)', () => {
  // ----------------------------------------------------
  // AMP-50 [判别]: useForm 数据读写
  // ----------------------------------------------------
  it('AMP-50 [判别]: useForm 支持路径读写、函数式更新与批量覆盖', () => {
    const form = useForm({ user: { name: '张三', age: 18 } }, []);

    expect(form.getFormData('user.name')).toBe('张三');
    form.setFormData('user.name', '李四');
    expect(form.getFormData('user.name')).toBe('李四');

    form.setFormData('user.age', (prev: number) => prev + 1);
    expect(form.getFormData('user.age')).toBe(19);

    form.setFormData({ user: { name: '王五', age: 20 } });
    expect(form.getFormData('user.name')).toBe('王五');
  });

  // ----------------------------------------------------
  // AMP-51 [判别]: useFields 字段增删改查
  // ----------------------------------------------------
  it('AMP-51 [判别]: useFields 支持按路径增删改查与父级查找', () => {
    const { fields, getField, setField, appendField, deleteField } = useFields([
      { path: 'name', label: '姓名' },
      { path: 'age', label: '年龄' },
    ]);

    expect(fields.value).toHaveLength(2);
    expect(getField('name')?.label).toBe('姓名');

    setField('name', { label: '用户名' });
    expect(getField('name')?.label).toBe('用户名');

    appendField('name', { path: 'email', label: '邮箱' });
    expect(fields.value.map(field => field.path)).toEqual([
      'name',
      'email',
      'age',
    ]);

    deleteField('email');
    expect(fields.value.map(field => field.path)).toEqual(['name', 'age']);
  });

  // ----------------------------------------------------
  // AMP-52 [判别]: useFormRef 实例引用
  // ----------------------------------------------------
  it('AMP-52 [判别]: useFormRef 的 setFormRef 写入实例并可清空', () => {
    const { formRef, setFormRef } = useFormRef();
    expect(formRef.value).toBeUndefined();

    const fake = { validate: () => Promise.resolve() } as any;
    setFormRef(fake);
    expect(formRef.value?.validate).toBe(fake.validate);

    setFormRef(undefined as any);
    expect(formRef.value).toBeUndefined();
  });

  // ----------------------------------------------------
  // AMP-53 [判别]: useLocale 默认语言
  // ----------------------------------------------------
  it('AMP-53 [判别]: useLocale 默认返回简体中文文案', async () => {
    const Probe = defineComponent({
      setup() {
        const { t, lang } = useLocale();
        return () =>
          h('div', { class: 'probe' }, [
            t('input.placeholder'),
            '|',
            t('cascader.placeholder'),
            '|',
            lang.value,
          ]);
      },
    });
    const wrapper = mount(Probe);
    await flushPromises();

    expect(wrapper.find('.probe').text()).toBe('请输入|请选择|zh-CN');
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-54 [判别]: useLocale 跟随宿主语言
  // ----------------------------------------------------
  it('AMP-54 [判别]: useLocale 跟随宿主 ConfigProvider 的 en_US 切换', async () => {
    const Probe = defineComponent({
      setup() {
        const { t, lang } = useLocale();
        return () =>
          h('div', { class: 'probe' }, [
            t('input.placeholder'),
            '|',
            t('picker.placeholder'),
            '|',
            lang.value,
          ]);
      },
    });
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              ConfigProvider as any,
              { locale: enUS },
              { default: () => h(Probe) }
            );
        },
      })
    );
    await flushPromises();

    expect(wrapper.find('.probe').text()).toBe(
      'Please enter|Please select|en-US'
    );
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-55 [判别]: locale 覆盖优先级
  // ----------------------------------------------------
  it('AMP-55 [判别]: Provider locale 覆盖优先于宿主语言包', async () => {
    const Probe = defineComponent({
      setup() {
        const { t } = useLocale();
        return () => h('div', { class: 'probe' }, t('input.placeholder'));
      },
    });
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              ProComponentProvider as any,
              { locale: { 'input.placeholder': '请填写' } },
              { default: () => h(Probe) }
            );
        },
      })
    );
    await flushPromises();

    expect(wrapper.find('.probe').text()).toBe('请填写');
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // AMP-56 [判别]: ProForm 内的 useForm 复用注入实例
  // ----------------------------------------------------
  it('AMP-56 [判别]: ProForm 子树内 useForm(false) 复用同一表单实例', async () => {
    const form = useForm({ name: '张三' }, []);
    let injected: any;
    const Probe = defineComponent({
      setup() {
        injected = useForm(false);
        return () => h('div', {});
      },
    });
    const wrapper = mount(
      defineComponent({
        setup() {
          return () => h(ProForm as any, { form }, { default: () => h(Probe) });
        },
      }),
      { global: { stubs: { transition: false } } }
    );
    await flushPromises();

    injected.setFormData('name', '李四');
    expect(form.getFormData('name')).toBe('李四');
    wrapper.unmount();
  });
});
