import { describe, it, expect } from 'vitest';
import { flushPromises } from '@vue/test-utils';
import { defineComponent, h } from 'vue';
import { useForm } from '../src/components/form/hooks/useForm';
import { INJECT_CONFIG } from '../src/components/component-provider/constants';
import type { Field } from '../src/components/form/types';
import { mountProForm } from './helpers/mount';

const hobbyField = (extra: Record<string, any> = {}): Field =>
  ({
    path: 'hobbies',
    label: '爱好',
    component: 'checkbox-group',
    options: ['阅读', '运动', '音乐'],
    popup: { getContainer: false },
    ...extra,
  }) as Field;

const mountHobby = (
  field: Record<string, any> = {},
  provide?: any,
  value: string[] = []
) => {
  const form = useForm({ hobbies: value }, [hobbyField(field)]);
  const { wrapper } = mountProForm({
    form,
    ...(provide ? { provide } : {}),
  });
  return { form, wrapper };
};

describe('字段弹层契约测试 (antdv-next-mobile-pro)', () => {
  // FPC-01 [判别]: 按需渲染
  it('FPC-01 [判别]: 未打开时不渲染操作栏与内容', async () => {
    const { wrapper } = mountHobby();
    await flushPromises();
    expect(wrapper.find('.pro-field-popup-header').exists()).toBe(false);
    expect(wrapper.find('.am-checkbox-group').exists()).toBe(false);
    wrapper.unmount();
  });

  // FPC-02 [判别]: 三段式操作栏与标题兜底
  it('FPC-02 [判别]: 打开后渲染「取消 · 标题 · 确定」，标题缺省取字段 label', async () => {
    const { form, wrapper } = mountHobby();
    await flushPromises();
    await wrapper.find('.pro-field-display').trigger('click');
    await flushPromises();

    expect(form.formPopup.visible.value).toBe(true);
    expect(wrapper.find('.pro-field-popup-title').text()).toBe('爱好');
    expect(wrapper.find('.pro-field-popup-cancel').text()).not.toBe('');
    expect(wrapper.find('.pro-field-popup-confirm').text()).not.toBe('');
    wrapper.unmount();
  });

  // FPC-03 [判别]: 取消丢弃、确认写回
  it('FPC-03 [判别]: 取消丢弃草稿，确认把草稿写回 formData', async () => {
    const { form, wrapper } = mountHobby();
    await flushPromises();
    await wrapper.find('.pro-field-display').trigger('click');
    await flushPromises();

    form.formPopup.updateValue(['运动']);
    await wrapper.find('.pro-field-popup-cancel').trigger('click');
    await flushPromises();
    expect(form.getFormData('hobbies')).toEqual([]);
    expect(form.formPopup.visible.value).toBe(false);

    await wrapper.find('.pro-field-display').trigger('click');
    await flushPromises();
    form.formPopup.updateValue(['运动']);
    await wrapper.find('.pro-field-popup-confirm').trigger('click');
    await flushPromises();
    expect(form.getFormData('hobbies')).toEqual(['运动']);
    wrapper.unmount();
  });

  // FPC-04 [判别]: header 自定义内容与 footer
  it('FPC-04 [判别]: header 自定义内容与 footer 渲染', async () => {
    const { wrapper } = mountHobby({
      popup: {
        getContainer: false,
        title: '自定义标题',
        confirmText: '完成',
        cancelText: '返回',
        footer: () => h('div', { class: 'popup-footer' }, '底部说明'),
      },
    });
    await flushPromises();
    await wrapper.find('.pro-field-display').trigger('click');
    await flushPromises();

    expect(wrapper.find('.pro-field-popup-header').exists()).toBe(true);
    expect(wrapper.find('.pro-field-popup-title').text()).toBe('自定义标题');
    expect(wrapper.find('.pro-field-popup-confirm').text()).toBe('完成');
    expect(wrapper.find('.pro-field-popup-cancel').text()).toBe('返回');
    expect(wrapper.find('.popup-footer').exists()).toBe(true);
    wrapper.unmount();
  });

  // FPC-06 [判别]: Provider 默认属性生效
  it('FPC-06 [判别]: componentVars 的 pro-field-popup 默认属性生效', async () => {
    const { wrapper } = mountHobby(
      {},
      {
        [INJECT_CONFIG['pro-field-popup'].injectionKey as symbol]: {
          confirmText: '完成',
        },
      }
    );
    await flushPromises();
    await wrapper.find('.pro-field-display').trigger('click');
    await flushPromises();
    expect(wrapper.find('.pro-field-popup-confirm').text()).toBe('完成');
    wrapper.unmount();
  });

  // FPC-07 [判别]: 遮罩/返回关闭等价于取消
  it('FPC-07 [判别]: 宿主外壳发出关闭时按取消处理', async () => {
    const { form, wrapper } = mountHobby();
    await flushPromises();
    await wrapper.find('.pro-field-display').trigger('click');
    await flushPromises();

    form.formPopup.updateValue(['运动']);
    wrapper.findComponent({ name: 'AmDrawer' }).vm.$emit('close');
    await flushPromises();

    expect(form.formPopup.visible.value).toBe(false);
    expect(form.getFormData('hobbies')).toEqual([]);
    wrapper.unmount();
  });

  // FPC-08 [判别]: 自定义展示区（组件）
  it('FPC-08 [判别]: displayRender 组件渲染自定义内容并支持点击打开', async () => {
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
    const { form, wrapper } = mountHobby(
      { displayRender: Chips } as any,
      undefined,
      ['阅读']
    );
    await flushPromises();

    expect(wrapper.findAll('.chip').map(el => el.text())).toEqual(['阅读']);
    const button = wrapper.find('.pro-field-display-button');
    expect(button.exists()).toBe(true);
    await button.trigger('click');
    await flushPromises();
    expect(form.formPopup.visible.value).toBe(true);
    wrapper.unmount();
  });

  // FPC-09 [判别]: 自定义展示区（函数）+ ctx.clear
  it('FPC-09 [判别]: displayRender 函数式渲染可调用 ctx.clear 清空且不打开弹层', async () => {
    const { form, wrapper } = mountHobby(
      {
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
            ctx.hasValue ? ctx.text : '空值'
          ),
      } as any,
      undefined,
      ['阅读']
    );
    await flushPromises();

    expect(wrapper.find('.fn-render').text()).toBe('["阅读"]');
    expect(wrapper.find('.pro-field-display-clear').exists()).toBe(true);
    await wrapper.find('.fn-render').trigger('click');
    await flushPromises();
    expect(form.getFormData('hobbies')).toEqual([]);
    expect(form.formPopup.visible.value).toBe(false);
    wrapper.unmount();
  });

  // FPC-10 [判别]: 自定义展示区清空按钮按 hasValue 判定
  it('FPC-10 [判别]: displayRender 下文本为空但值非空时仍显示清空按钮', async () => {
    const { wrapper } = mountHobby(
      {
        allowClear: true,
        displayFormatter: () => '',
        displayRender: (ctx: any) =>
          h('span', { class: 'len' }, `len:${ctx.value?.length ?? 0}`),
      } as any,
      undefined,
      ['阅读']
    );
    await flushPromises();
    expect(wrapper.find('.len').text()).toBe('len:1');
    expect(wrapper.find('.pro-field-display-clear').exists()).toBe(true);
    await wrapper.find('.pro-field-display-clear').trigger('click');
    await flushPromises();
    expect(wrapper.find('.pro-field-display-clear').exists()).toBe(false);
    wrapper.unmount();
  });
});
