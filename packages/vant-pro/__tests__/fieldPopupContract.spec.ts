import { describe, it, expect } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { defineComponent, h } from 'vue';
import { Locale } from 'vant';
import vanZhCN from 'vant/es/locale/lang/zh-CN';
import vanEnUS from 'vant/es/locale/lang/en-US';
import { Field as VanField, Picker } from '../src/shared/ui';
import ProForm from '../src/components/form/components/ProForm/index.vue';
import ProComponentProvider from '../src/components/component-provider/components/index.vue';
import { useForm } from '../src/components/form/hooks/useForm';
import { INJECT_CONFIG } from '../src/components/component-provider/constants';
import FieldPopup from '../src/components/form/components/FieldPopup/index.vue';
import { FIELD_POPUP_SEMANTIC_KEYS } from '../src/components/form/types';
import { asInternal } from './helpers/internal';

const columns = [
  { text: '杭州', value: 'Hangzhou' },
  { text: '宁波', value: 'Ningbo' },
];

const mountPickerPopup = (
  field: Record<string, any> = {},
  provide?: Record<symbol, any>
) => {
  const form = useForm({ city: ['Hangzhou'] }, [
    {
      path: 'city',
      label: '城市',
      component: 'picker',
      popup: true,
      columns,
      ...field,
    } as any,
  ]);
  const wrapper = mount(ProForm, {
    props: { form },
    global: {
      stubs: { transition: false },
      ...(provide ? { provide } : {}),
    },
  });
  return { form, wrapper };
};

describe('字段弹层契约测试 (vant-pro)', () => {
  // FPC-01 [判别]: 操作栏与内容按需渲染
  it('FPC-01 [判别]: 未打开时不渲染操作栏与内容', async () => {
    const { wrapper } = mountPickerPopup();
    await flushPromises();
    expect(wrapper.find('.pro-field-popup-header').exists()).toBe(false);
    expect(wrapper.findComponent(Picker).exists()).toBe(false);
    wrapper.unmount();
  });

  // FPC-02 [判别]: 三段式操作栏与标题兜底
  it('FPC-02 [判别]: 打开后渲染「取消 · 标题 · 确定」，标题缺省取字段 label', async () => {
    const { form, wrapper } = mountPickerPopup();
    await flushPromises();
    await wrapper.findComponent(VanField).trigger('click');
    await flushPromises();

    expect(form.formPopup.visible.value).toBe(true);
    expect(wrapper.find('.pro-field-popup-header').exists()).toBe(true);
    expect(wrapper.find('.pro-field-popup-title').text()).toBe('城市');
    expect(wrapper.find('.pro-field-popup-cancel').text()).toBe('取消');
    expect(wrapper.find('.pro-field-popup-confirm').text()).toBe('确认');
    expect(wrapper.findComponent(VanField).props('maxlength')).toBeUndefined();
    wrapper.unmount();
  });

  // FPC-03 [判别]: 取消丢弃、确认写回
  it('FPC-03 [判别]: 取消丢弃草稿，确认把草稿写回 formData', async () => {
    const { form, wrapper } = mountPickerPopup();
    await flushPromises();
    await wrapper.findComponent(VanField).trigger('click');
    await flushPromises();

    form.formPopup.updateValue(['Ningbo']);
    await wrapper.find('.pro-field-popup-cancel').trigger('click');
    await flushPromises();
    expect(form.getFormData('city')).toEqual(['Hangzhou']);
    expect(form.formPopup.visible.value).toBe(false);

    await wrapper.findComponent(VanField).trigger('click');
    await flushPromises();
    form.formPopup.updateValue(['Ningbo']);
    await wrapper.find('.pro-field-popup-confirm').trigger('click');
    await flushPromises();
    expect(form.getFormData('city')).toEqual(['Ningbo']);
    expect(wrapper.findComponent(VanField).props('modelValue')).toEqual([
      'Ningbo',
    ]);
    wrapper.unmount();
  });

  // FPC-04 [判别]: header 自定义标题/按钮内容 + footer
  it('FPC-04 [判别]: header 自定义内容与 footer 渲染', async () => {
    const { wrapper } = mountPickerPopup({
      popup: {
        title: '自定义标题',
        confirmText: '完成',
        cancelText: '返回',
        footer: () => h('div', { class: 'popup-footer' }, '底部说明'),
      },
    });
    await flushPromises();
    await wrapper.findComponent(VanField).trigger('click');
    await flushPromises();

    expect(wrapper.find('.pro-field-popup-header').exists()).toBe(true);
    expect(wrapper.find('.pro-field-popup-title').text()).toBe('自定义标题');
    expect(wrapper.find('.pro-field-popup-confirm').text()).toBe('完成');
    expect(wrapper.find('.pro-field-popup-cancel').text()).toBe('返回');
    expect(wrapper.find('.popup-footer').exists()).toBe(true);
    wrapper.unmount();
  });

  // FPC-05 [判别]: 弹层字段默认关闭控件自带 toolbar
  it('FPC-05 [判别]: 弹层模式下自带操作栏的控件默认 showToolbar=false，显式覆盖时保留', async () => {
    const { wrapper } = mountPickerPopup();
    await flushPromises();
    await wrapper.findComponent(VanField).trigger('click');
    await flushPromises();
    expect(wrapper.findComponent(Picker).props('showToolbar')).toBe(false);
    wrapper.unmount();

    const overridden = mountPickerPopup({ showToolbar: true });
    await flushPromises();
    await overridden.wrapper.findComponent(VanField).trigger('click');
    await flushPromises();
    expect(overridden.wrapper.findComponent(Picker).props('showToolbar')).toBe(
      true
    );
    overridden.wrapper.unmount();

    const inline = mountPickerPopup({ popup: false });
    await flushPromises();
    expect(inline.wrapper.findComponent(Picker).props('showToolbar')).toBe(
      false
    );
    inline.wrapper.unmount();
  });

  // FPC-06 [判别]: Provider 默认属性生效
  it('FPC-06 [判别]: componentVars 的 pro-field-popup 默认属性生效，字段配置优先', async () => {
    const { wrapper } = mountPickerPopup(
      {},
      {
        [INJECT_CONFIG['pro-field-popup'].injectionKey as symbol]: {
          confirmText: '完成',
        },
      }
    );
    await flushPromises();
    await wrapper.findComponent(VanField).trigger('click');
    await flushPromises();
    expect(wrapper.find('.pro-field-popup-confirm').text()).toBe('完成');
    wrapper.unmount();
  });

  // FPC-07 [判别]: 遮罩/返回关闭等价于取消
  it('FPC-07 [判别]: 宿主 Popup 发出 close 时按取消处理', async () => {
    const { form, wrapper } = mountPickerPopup();
    await flushPromises();
    await wrapper.findComponent(VanField).trigger('click');
    await flushPromises();

    form.formPopup.updateValue(['Ningbo']);
    wrapper.findComponent({ name: 'VanPopup' }).vm.$emit('close');
    await flushPromises();

    expect(form.formPopup.visible.value).toBe(false);
    expect(form.getFormData('city')).toEqual(['Hangzhou']);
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
    const { form, wrapper } = mountPickerPopup({ displayRender: Chips });
    await flushPromises();

    expect(wrapper.findAll('.chip').map(el => el.text())).toEqual(['Hangzhou']);
    const button = wrapper.find('.pro-field-display-button');
    expect(button.exists()).toBe(true);
    await button.trigger('click');
    await flushPromises();
    expect(form.formPopup.visible.value).toBe(true);
    wrapper.unmount();
  });

  // FPC-09 [判别]: 自定义展示区（函数）+ ctx.clear
  it('FPC-09 [判别]: displayRender 函数式渲染可调用 ctx.clear 清空且不打开弹层', async () => {
    const { form, wrapper } = mountPickerPopup({
      clearable: true,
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
    });
    await flushPromises();

    expect(wrapper.find('.fn-render').exists()).toBe(true);
    expect(wrapper.find('.pro-field-display-clear').exists()).toBe(true);
    await wrapper.find('.fn-render').trigger('click');
    await flushPromises();
    expect(form.getFormData('city')).toEqual([]);
    expect(form.formPopup.visible.value).toBe(false);
    wrapper.unmount();
  });

  // FPC-10 [判别]: 自定义展示区清空按钮按 hasValue 判定
  it('FPC-10 [判别]: displayRender 下文本为空但值非空时仍显示清空按钮', async () => {
    const { form, wrapper } = mountPickerPopup({
      clearable: true,
      displayFormatter: () => '',
      displayRender: (ctx: any) =>
        h('span', { class: 'len' }, `len:${ctx.value?.length ?? 0}`),
    });
    await flushPromises();
    expect(wrapper.find('.len').text()).toBe('len:1');
    expect(wrapper.find('.pro-field-display-clear').exists()).toBe(true);
    expect(
      wrapper.find('.pro-field-display-clear .van-icon-clear').exists()
    ).toBe(true);
    await wrapper.find('.pro-field-display-clear').trigger('click');
    await flushPromises();
    expect(form.getFormData('city')).toEqual([]);
    expect(wrapper.find('.pro-field-display-clear').exists()).toBe(false);
    wrapper.unmount();
  });

  // FPC-11 [判别]: 操作栏文案跟随宿主语言，并可被字段配置覆盖
  it('FPC-11 [判别]: 操作栏文案跟随宿主语言，可被 header 内容覆盖', async () => {
    Locale.use('en-US', vanEnUS);
    try {
      const { wrapper } = mountPickerPopup();
      await flushPromises();
      await wrapper.find('.van-field').trigger('click');
      await flushPromises();
      expect(wrapper.find('.pro-field-popup-confirm').text()).toBe('Confirm');
      expect(wrapper.find('.pro-field-popup-cancel').text()).toBe('Cancel');
      wrapper.unmount();

      const { wrapper: customWrapper } = mountPickerPopup({
        popup: { confirmText: 'Done', cancelText: 'Back' },
      });
      await flushPromises();
      await customWrapper.find('.van-field').trigger('click');
      await flushPromises();
      expect(customWrapper.find('.pro-field-popup-confirm').text()).toBe(
        'Done'
      );
      expect(customWrapper.find('.pro-field-popup-cancel').text()).toBe('Back');
      customWrapper.unmount();
    } finally {
      Locale.use('zh-CN', vanZhCN);
    }
  });

  // FPC-12 [判别]: 默认点击真实遮罩按取消处理
  it('FPC-12 [判别]: 默认点击真实遮罩按取消处理', async () => {
    const { form, wrapper } = mountPickerPopup();
    await flushPromises();
    await wrapper.findComponent(VanField).trigger('click');
    await flushPromises();

    form.formPopup.updateValue(['Ningbo']);
    const overlay = wrapper.find('.van-overlay');
    expect(overlay.exists()).toBe(true);
    await overlay.trigger('click');
    await flushPromises();

    expect(form.formPopup.visible.value).toBe(false);
    expect(form.getFormData('city')).toEqual(['Hangzhou']);
    wrapper.unmount();
  });

  // FPC-13 [判别]: 字段级 popup 配置覆盖 Provider 默认值
  it('FPC-13 [判别]: 字段级 popup 配置优先级高于 Provider', async () => {
    const provider = {
      [INJECT_CONFIG['pro-field-popup'].injectionKey as symbol]: {
        position: 'top',
        closeOnClickOverlay: false,
      },
    };
    const { wrapper } = mountPickerPopup({}, provider);
    await flushPromises();
    await wrapper.findComponent(VanField).trigger('click');
    await flushPromises();
    const popup = wrapper.findComponent({ name: 'VanPopup' });
    expect(popup.props('position')).toBe('top');
    expect(popup.props('closeOnClickOverlay')).toBe(false);
    wrapper.unmount();

    const fieldLevel = mountPickerPopup(
      { popup: { position: 'right', closeOnClickOverlay: true } },
      provider
    );
    await flushPromises();
    await fieldLevel.wrapper.findComponent(VanField).trigger('click');
    await flushPromises();
    const fieldPopup = fieldLevel.wrapper.findComponent({ name: 'VanPopup' });
    expect(fieldPopup.props('position')).toBe('right');
    expect(fieldPopup.props('closeOnClickOverlay')).toBe(true);
    fieldLevel.wrapper.unmount();
  });

  // FPC-14 [判别]: 禁用字段不渲染清空按钮，值不会被清空
  it('FPC-14 [判别]: 禁用字段不渲染清空按钮且值保持不变', async () => {
    const { form, wrapper } = mountPickerPopup({
      disabled: true,
      clearable: true,
      displayRender: () => h('span', { class: 'disabled-display' }, '禁用展示'),
    });
    await flushPromises();
    expect(wrapper.find('.disabled-display').exists()).toBe(true);
    expect(wrapper.find('.pro-field-display-clear').exists()).toBe(false);
    expect(form.getFormData('city')).toEqual(['Hangzhou']);
    wrapper.unmount();
  });

  // FPC-15 [判别]: Provider 语义键不会泄漏为宿主 Popup DOM 属性
  it('FPC-15 [判别]: Provider 语义键不落到 Popup 根节点', async () => {
    const form = useForm({ city: ['Hangzhou'] }, [
      {
        path: 'city',
        label: '城市',
        component: 'picker',
        popup: true,
        columns,
      } as any,
    ]);
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(
            ProComponentProvider,
            {
              componentVars: {
                'pro-field-popup': {
                  position: 'top',
                  confirmText: '完成',
                } as any,
              },
            },
            { default: () => h(ProForm as any, { form }) }
          ),
      }),
      { global: { stubs: { transition: false } } }
    );
    await flushPromises();
    await wrapper.findComponent(VanField).trigger('click');
    await flushPromises();

    const popup = wrapper.find('.van-popup');
    expect(popup.attributes()).not.toHaveProperty('header');
    expect(wrapper.find('.pro-field-popup-confirm').text()).toBe('完成');
    expect(wrapper.find('.pro-field-popup-cancel').exists()).toBe(true);
    wrapper.unmount();
  });

  // FPC-16 [判别]: 写公开 popupFieldValue 立即驱动弹层控件
  it('FPC-16 [判别]: 写公开 popupFieldValue 驱动弹层控件并参与确认', async () => {
    const { form, wrapper } = mountPickerPopup();
    await flushPromises();
    await wrapper.findComponent(VanField).trigger('click');
    await flushPromises();

    const picker = wrapper.findComponent({ name: 'VanPicker' });
    expect(picker.props('modelValue')).toEqual(['Hangzhou']);

    form.formPopup.updateValue(['Ningbo']);
    await flushPromises();
    expect(picker.props('modelValue')).toEqual(['Ningbo']);

    form.formPopup.confirm();
    await flushPromises();
    expect(form.getFormData('city')).toEqual(['Ningbo']);
    wrapper.unmount();
  });

  // FPC-17 [判别]: 普通弹层分支也提供清空入口
  it('FPC-17 [判别]: 普通弹层分支可清空字段值', async () => {
    const { form, wrapper } = mountPickerPopup({ clearable: true });
    await flushPromises();
    const clear = wrapper.find('.pro-field-display-clear');
    expect(clear.exists()).toBe(true);
    expect(clear.element.tagName).toBe('BUTTON');
    await clear.trigger('click');
    await flushPromises();
    expect(form.getFormData('city')).toEqual([]);
    expect(form.formPopup.visible.value).toBe(false);
    wrapper.unmount();
  });

  // FPC-18 [判别]: 展示区不使用嵌套表单控件，交互语义只在外层单元格
  it('FPC-18 [判别]: 展示区无嵌套 input，displayRender 内层不再承担交互语义', async () => {
    const plain = mountPickerPopup();
    await flushPromises();
    const display = plain.wrapper.find('.pro-field-popup-display');
    expect(display.element.tagName).toBe('SPAN');
    expect(plain.wrapper.find('.pro-field-popup-input input').exists()).toBe(
      false
    );
    const cell = plain.wrapper.find('.van-field');
    expect(cell.attributes('role')).toBe('button');
    expect(cell.attributes('tabindex')).toBe('0');
    plain.wrapper.unmount();

    const custom = mountPickerPopup({
      displayRender: () => h('span', { class: 'a11y-display' }, '自定义'),
    });
    await flushPromises();
    const trigger = custom.wrapper.find('.pro-field-display-button');
    expect(trigger.element.tagName).toBe('DIV');
    expect(trigger.attributes('role')).toBeUndefined();
    expect(trigger.attributes('tabindex')).toBeUndefined();
    const customCell = custom.wrapper.find('.van-field');
    expect(customCell.attributes('role')).toBe('button');
    expect(customCell.attributes('tabindex')).toBe('0');
    await customCell.trigger('keydown', { key: 'Enter' });
    await flushPromises();
    expect(custom.form.formPopup.visible.value).toBe(true);
    custom.wrapper.unmount();
  });

  // FPC-19 [判别]: 运行时语义 key 清单与 FieldPopup 声明属性一致
  it('FPC-19 [判别]: FIELD_POPUP_SEMANTIC_KEYS 被 FieldPopup 属性声明完整覆盖', () => {
    expect(Object.keys(FieldPopup.props)).toEqual(
      expect.arrayContaining([...FIELD_POPUP_SEMANTIC_KEYS])
    );
  });

  // FPC-20 [判别]: 默认展示分支支持 Enter/Space 打开弹层
  it('FPC-20 [判别]: 默认展示分支支持键盘打开弹层', async () => {
    const enterCase = mountPickerPopup();
    await flushPromises();
    const enterField = enterCase.wrapper.find('.van-field');
    await enterField.trigger('keydown', { key: 'Enter' });
    await flushPromises();
    expect(enterCase.form.formPopup.visible.value).toBe(true);
    await enterCase.wrapper.find('.pro-field-popup-cancel').trigger('click');
    enterCase.wrapper.unmount();

    const spaceCase = mountPickerPopup();
    await flushPromises();
    const spaceField = spaceCase.wrapper.find('.van-field');
    await spaceField.trigger('keydown', { key: ' ' });
    await flushPromises();
    expect(spaceCase.form.formPopup.visible.value).toBe(true);
    spaceCase.wrapper.unmount();
  });

  // FPC-21 [判别]: 弹层具备可访问名称与 modal 语义
  it('FPC-21 [判别]: Popup 通过标题 id 提供可访问名称', async () => {
    const { wrapper } = mountPickerPopup();
    await flushPromises();
    await wrapper.find('.van-field').trigger('click');
    await flushPromises();

    const title = wrapper.find('.pro-field-popup-title');
    const titleId = title.attributes('id');
    expect(titleId).toBeTruthy();
    const popup = wrapper.find('.van-popup');
    expect(popup.attributes('aria-labelledby')).toBe(titleId);
    expect(popup.attributes('aria-modal')).toBe('true');
    wrapper.unmount();
  });

  // FPC-22 [判别]: 关闭期间保留内容，宿主 closed 后进入 idle
  it('FPC-22 [判别]: phase 关闭期间保留内容，宿主 closed 后清理', async () => {
    const { form, wrapper } = mountPickerPopup();
    await flushPromises();
    await wrapper.find('.van-field').trigger('click');
    await flushPromises();
    form.formPopup.cancel();
    await flushPromises();

    expect(asInternal(form.formPopup)._phase.value).toBe('closing');
    expect(asInternal(form.formPopup)._popupFieldPath.value).toBe('city');
    expect(form.formPopup.value.value).toEqual(['Hangzhou']);

    wrapper.findComponent(FieldPopup).vm.$emit('closed');
    await flushPromises();
    expect(asInternal(form.formPopup)._phase.value).toBe('idle');
    expect(asInternal(form.formPopup)._popupFieldPath.value).toBeUndefined();

    form.formPopup.open({ path: 'next', value: ['Ningbo'] });
    expect(asInternal(form.formPopup)._phase.value).toBe('open');
    wrapper.findComponent(FieldPopup).vm.$emit('closed');
    await flushPromises();
    expect(asInternal(form.formPopup)._phase.value).toBe('open');
    wrapper.unmount();
  });

  // FPC-23 [判别]: 默认 popup 组件无需 displayFormatter 也能展示 label
  it('FPC-23 [判别]: picker 默认展示 columns 对应文案', async () => {
    const { wrapper } = mountPickerPopup();
    await flushPromises();
    expect(wrapper.find('.pro-field-popup-display').text()).toBe('杭州');
    wrapper.unmount();
  });

  // FPC-24 [判别]: Provider componentVars 可覆盖默认 displayFormatter
  it('FPC-24 [判别]: Provider 覆盖默认 displayFormatter', async () => {
    const form = useForm({ city: ['Hangzhou'] }, [
      {
        path: 'city',
        label: '城市',
        component: 'picker',
        columns,
      } as any,
    ]);
    const wrapper = mount(ProComponentProvider, {
      props: {
        componentVars: {
          picker: {
            displayFormatter: () => '自定义展示',
          },
        },
      },
      slots: {
        default: () =>
          h(ProForm as any, {
            form,
          }),
      },
      global: { stubs: { transition: false } },
    });
    await flushPromises();
    expect(wrapper.find('.pro-field-popup-display').text()).toBe('自定义展示');
    wrapper.unmount();
  });

  // FPC-25 [判别]: 空集合回退占位符
  it('FPC-25 [判别]: 空 picker 显示 placeholder 而非 []', async () => {
    const form = useForm({ city: [] as string[] }, [
      {
        path: 'city',
        label: '城市',
        component: 'picker',
        popup: true,
        columns,
        placeholder: '请选择城市',
      } as any,
    ]);
    const wrapper = mount(ProForm, {
      props: { form },
      global: { stubs: { transition: false } },
    });
    await flushPromises();
    expect(wrapper.find('.pro-field-popup-display').text()).toBe('请选择城市');
    wrapper.unmount();
  });

  // FPC-26 [判别]: 清空按钮键盘事件不冒泡打开弹层
  it('FPC-26 [判别]: 清空按钮 keydown 不打开弹层', async () => {
    const { form, wrapper } = mountPickerPopup({ clearable: true });
    await flushPromises();
    const clear = wrapper.find('.pro-field-display-clear');
    expect(clear.exists()).toBe(true);
    await clear.trigger('keydown', { key: 'Enter' });
    await flushPromises();
    expect(form.formPopup.visible.value).toBe(false);

    await clear.trigger('click');
    await flushPromises();
    expect(form.getFormData('city')).toEqual([]);
    wrapper.unmount();
  });

  // FPC-28 [判别]: 手动 open 不传 fieldId 仍渲染唯一 path 内容
  it('FPC-28 [判别]: 手动 open 唯一 path 不传 fieldId 也渲染内容', async () => {
    const { form, wrapper } = mountPickerPopup();
    await flushPromises();
    form.formPopup.open({ path: 'city', value: ['Hangzhou'] });
    await flushPromises();
    expect(wrapper.findComponent({ name: 'VanPicker' }).exists()).toBe(true);
    form.formPopup.dispose();
    wrapper.unmount();
  });

  // FPC-29 [判别]: 弹层关闭 getComponentRef 返回 undefined
  it('FPC-29 [判别]: 弹层关闭后 getComponentRef 返回 undefined', async () => {
    const { form, wrapper } = mountPickerPopup();
    await flushPromises();
    await wrapper.find('.van-field').trigger('click');
    await flushPromises();
    const field = form.fields.value[0] as any;
    expect(field.getComponentRef()).toBeTruthy();
    form.formPopup.cancel();
    asInternal(form.formPopup)._finishClose();
    await flushPromises();
    expect(field.getComponentRef()).toBeUndefined();
    wrapper.unmount();
  });

  // FPC-30 [判别]: 弹层触发器声明 aria-haspopup
  it('FPC-30 [判别]: 弹层触发器声明 aria-haspopup=dialog', async () => {
    const { wrapper } = mountPickerPopup();
    await flushPromises();
    expect(wrapper.find('.van-field').attributes('aria-haspopup')).toBe(
      'dialog'
    );
    wrapper.unmount();
  });
  // FPC-31 [判别]: Cascader 的 finish/close 经 Provider 事件名映射驱动弹层
  it('FPC-31 [判别]: Cascader finish/close 驱动弹层确认与取消', async () => {
    const form = useForm({ region: [] }, [
      {
        path: 'region',
        label: '地区',
        component: 'cascader',
        options: [
          {
            text: '浙江',
            value: 'zj',
            children: [{ text: '杭州', value: 'hz' }],
          },
        ],
      } as any,
    ]);
    const wrapper = mount(ProForm, {
      props: { form },
      global: { stubs: { transition: false } },
    });
    await flushPromises();

    await wrapper.findComponent(VanField).trigger('click');
    await flushPromises();
    expect(form.formPopup.visible.value).toBe(true);
    const cascader = wrapper.findComponent({ name: 'VanCascader' });
    expect(cascader.exists()).toBe(true);
    expect(cascader.props('showHeader')).toBe(true);
    expect(cascader.props('title')).toBeUndefined();
    expect(wrapper.find('.pro-field-popup-header').exists()).toBe(false);

    cascader.vm.$emit('finish', ['zj', 'hz']);
    await flushPromises();
    expect(form.formPopup.visible.value).toBe(false);
    expect(asInternal(form.formPopup)._phase.value).toBe('closing');
    asInternal(form.formPopup)._finishClose();

    await wrapper.findComponent(VanField).trigger('click');
    await flushPromises();
    const reopened = wrapper.findComponent({ name: 'VanCascader' });
    reopened.vm.$emit('close');
    await flushPromises();
    expect(form.formPopup.visible.value).toBe(false);
    expect(asInternal(form.formPopup)._phase.value).toBe('closing');
    wrapper.unmount();
  });
  // FPC-32 [判别]: popup.clearIcon 自定义清空内容
  it('FPC-32 [判别]: popup.clearIcon 替换清空按钮内容', async () => {
    const { wrapper } = mountPickerPopup({
      clearable: true,
      popup: {
        clearIcon: () => h('span', { class: 'custom-clear' }, '!'),
      },
    });
    await flushPromises();
    expect(
      wrapper.find('.pro-field-display-clear .custom-clear').exists()
    ).toBe(true);
    expect(wrapper.find('.pro-field-display-clear').text()).toBe('!');
    wrapper.unmount();
  });

  // FPC-33 [判别]: Provider pro-field-popup.clearIcon 作为默认清空内容
  it('FPC-33 [判别]: Provider clearIcon 生效且字段级优先', async () => {
    const provider = {
      [INJECT_CONFIG['pro-field-popup'].injectionKey as symbol]: {
        clearIcon: () => h('span', { class: 'provider-clear' }, 'P'),
      },
    };
    const { wrapper } = mountPickerPopup({ clearable: true }, provider);
    await flushPromises();
    expect(
      wrapper.find('.pro-field-display-clear .provider-clear').exists()
    ).toBe(true);
    wrapper.unmount();

    const fieldLevel = mountPickerPopup(
      {
        clearable: true,
        popup: {
          clearIcon: () => h('span', { class: 'field-clear' }, 'F'),
        },
      },
      provider
    );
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
  // FPC-34 [判别]: Cascader/Area 的 Vant 标量值按默认展示格式化
  it('FPC-34 [判别]: Cascader/Area 标量值展示标签而非原始 code', async () => {
    const form = useForm({ region: 'hz', area: '110101' }, [
      {
        path: 'region',
        label: '地区',
        component: 'cascader',
        options: [
          {
            text: '浙江',
            value: 'zj',
            children: [{ text: '杭州', value: 'hz' }],
          },
        ],
      } as any,
      {
        path: 'area',
        label: '省市区',
        component: 'area',
        areaList: {
          province_list: { '110000': '北京市' },
          city_list: { '110100': '北京市' },
          county_list: { '110101': '东城区' },
        },
      } as any,
    ]);
    const wrapper = mount(ProForm, {
      props: { form },
      global: { stubs: { transition: false } },
    });
    await flushPromises();
    const texts = wrapper
      .findAll('.pro-field-popup-display')
      .map(node => node.text());
    expect(texts).toEqual(['浙江 / 杭州', '北京市 / 北京市 / 东城区']);
    wrapper.unmount();
  });
  // FPC-35 [判别]: showHeader=false 隐藏整个头部
  it('FPC-35 [判别]: showHeader=false 隐藏头部操作栏', async () => {
    const { form, wrapper } = mountPickerPopup({
      popup: { showHeader: false },
    });
    await flushPromises();
    await wrapper.findComponent(VanField).trigger('click');
    await flushPromises();
    expect(wrapper.find('.pro-field-popup-header').exists()).toBe(false);
    expect(wrapper.find('.pro-field-popup-confirm').exists()).toBe(false);
    expect(wrapper.find('.pro-field-popup-cancel').exists()).toBe(false);
    expect(wrapper.find('[role="dialog"]').attributes('aria-label')).toBe(
      '城市'
    );
    form.formPopup.cancel();
    wrapper.unmount();
  });
  // FPC-36 [判别]: 字段默认启用 clearable
  it('FPC-36 [判别]: 未显式 clearable 时默认展示清空入口', async () => {
    const { form, wrapper } = mountPickerPopup();
    await flushPromises();
    expect(wrapper.find('.pro-field-display-clear').exists()).toBe(true);
    expect(
      wrapper.find('.pro-field-display-clear .van-icon-clear').exists()
    ).toBe(true);
    await wrapper.find('.pro-field-display-clear').trigger('click');
    await flushPromises();
    expect(form.getFormData('city')).toEqual([]);
    wrapper.unmount();
  });
  // FPC-37 [判别]: Provider field.clearable 可关闭默认清空
  it('FPC-37 [判别]: Provider field.clearable=false 关闭默认清空', async () => {
    const form = useForm({ city: ['Hangzhou'] }, [
      {
        path: 'city',
        label: '城市',
        component: 'picker',
        popup: true,
        columns,
      } as any,
    ]);
    const wrapper = mount(ProComponentProvider, {
      props: { componentVars: { field: { clearable: false } } },
      slots: { default: () => h(ProForm, { form }) },
      global: { stubs: { transition: false } },
    });
    await flushPromises();
    expect(wrapper.find('.pro-field-display-clear').exists()).toBe(false);
    wrapper.unmount();
  });
  // FPC-38 [判别]: Provider 可配置弹层触发占位符
  it('FPC-38 [判别]: picker.placeholder 渲染到触发 VanField', async () => {
    const form = useForm({ city: ['Hangzhou'] }, [
      {
        path: 'city',
        label: '城市',
        component: 'picker',
        popup: true,
        columns,
      } as any,
    ]);
    const wrapper = mount(ProComponentProvider, {
      props: {
        componentVars: { picker: { placeholder: '请选择城市' } },
      },
      slots: { default: () => h(ProForm, { form }) },
      global: { stubs: { transition: false } },
    });
    await flushPromises();
    expect(wrapper.findComponent(VanField).props('placeholder')).toBe(
      '请选择城市'
    );
    wrapper.unmount();
  });
  // FPC-39 [判别]: Provider locale 驱动弹层占位符与 Cascader 标题
  it('FPC-39 [判别]: locale 覆盖统一驱动 popup 占位符', async () => {
    const form = useForm({ city: [], day: '', time: '', region: [] }, [
      {
        path: 'city',
        label: '城市',
        component: 'picker',
        columns,
      } as any,
      {
        path: 'day',
        label: '日期',
        component: 'date-picker',
      } as any,
      {
        path: 'time',
        label: '时间',
        component: 'time-picker',
      } as any,
      {
        path: 'region',
        label: '地区',
        component: 'cascader',
        options: [
          {
            text: '浙江',
            value: 'zj',
            children: [{ text: '杭州', value: 'hz' }],
          },
        ],
      } as any,
    ]);
    const wrapper = mount(ProComponentProvider, {
      props: {
        locale: { 'select.placeholder': 'Please select' },
      },
      slots: { default: () => h(ProForm, { form }) },
      global: { stubs: { transition: false } },
    });
    await flushPromises();
    const fields = wrapper.findAllComponents(VanField);
    expect(fields[0].props('placeholder')).toBe('Please select');
    expect(fields[1].props('placeholder')).toBe('Please select');
    expect(fields[2].props('placeholder')).toBe('Please select');
    expect(fields[3].props('placeholder')).toBe('Please select');
    await fields[3].trigger('click');
    await flushPromises();
    expect(wrapper.findComponent({ name: 'VanCascader' }).props('title')).toBe(
      'Please select'
    );
    wrapper.unmount();
  });
  // FPC-40 [判别]: 字段级 popup 对象保留 Provider popup 默认键
  it('FPC-40 [判别]: Provider cascader.popup 与字段 popup 对象合并', async () => {
    const form = useForm({ region: [] }, [
      {
        path: 'region',
        label: '地区',
        component: 'cascader',
        popup: { title: '选择地区' },
        options: [
          {
            text: '浙江',
            value: 'zj',
            children: [{ text: '杭州', value: 'hz' }],
          },
        ],
      } as any,
    ]);
    const wrapper = mount(ProForm, {
      props: { form },
      global: { stubs: { transition: false } },
    });
    await flushPromises();
    await wrapper.findComponent(VanField).trigger('click');
    await flushPromises();
    expect(wrapper.findAll('.pro-field-popup-header')).toHaveLength(0);
    expect(wrapper.findComponent({ name: 'VanCascader' }).exists()).toBe(true);
    expect(form.formPopup.config.value).toMatchObject({
      showHeader: false,
      title: '选择地区',
    });
    wrapper.unmount();
  });
});
