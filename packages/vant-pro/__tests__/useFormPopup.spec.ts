import { describe, it, expect, vi } from 'vitest';
import { defineComponent, h } from 'vue';
import { mount, flushPromises } from '@vue/test-utils';
import { useFormPopup } from '../src/components/form/hooks/useFormPopup';
import { useForm } from '../src/components/form/hooks/useForm';
import ProForm from '../src/components/form/components/ProForm/index.vue';
import { Field as VanField } from '../src/shared/ui';
import { asInternal } from './helpers/internal';

describe('useFormPopup Hook & Popup 交互测试 (vant-pro)', () => {
  // ----------------------------------------------------
  // VP-V15 [判别]: open(path, initialValue) 统一签名
  // ----------------------------------------------------
  it('VP-V15 [判别]: useFormPopup 的 open(path, initialValue) 统一签名可正确设置当前字段与初始值', () => {
    const popup = useFormPopup(true);
    expect(popup.visible.value).toBe(false);

    // 打开指定字段并赋予初始值
    popup.open({ path: 'address', value: ['330000', '330100'] });
    expect(popup.visible.value).toBe(true);
    expect(asInternal(popup)._popupFieldPath.value).toBe('address');
    expect(popup.value.value).toEqual(['330000', '330100']);

    // 关闭弹窗
    popup.dispose();
    expect(popup.visible.value).toBe(false);
    expect(asInternal(popup)._popupFieldPath.value).toBeUndefined();
    expect(popup.value.value).toBeUndefined();
  });

  // ----------------------------------------------------
  // VP-V8 [判别]: Popup 选择器点击与弹窗打开流程
  // ----------------------------------------------------
  it('VP-V8 [判别]: 点击配置了 popup 的只读输入框，能正确唤起对应的 formPopup', async () => {
    const form = useForm(
      {
        city: 'Hangzhou',
      },
      [
        {
          path: 'city',
          label: '城市选择',
          component: 'picker',
          popup: true,
        },
      ]
    );

    const wrapper = mount(ProForm, {
      props: { form },
      global: { stubs: { transition: false, teleport: true } },
    });

    await flushPromises();

    // 找到展现的 VanField 并模拟点击
    const field = wrapper.findComponent(VanField);
    expect(field.exists()).toBe(true);
    expect(field.props('readonly')).toBe(true);

    await field.trigger('click');
    await flushPromises();

    // 验证 formPopup 状态已更新为打开
    expect(form.formPopup.visible.value).toBe(true);
    expect(asInternal(form.formPopup)._popupFieldPath.value).toBe('city');
    expect(form.formPopup.value.value).toBe('Hangzhou');
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // VP-B9 [判别]: :form 场景下 useFormPopup() 注入当前表单实例的弹层
  // ----------------------------------------------------
  it('VP-B9 [判别]: 传 :form 时 useFormPopup() 路由到该实例的 formPopup', async () => {
    const form = useForm({ city: ['Hangzhou'] }, [
      {
        path: 'city',
        label: '城市',
        component: 'picker',
        popup: true,
        columns: [{ text: '杭州', value: 'Hangzhou' }],
      } as any,
    ]);
    let injectedPopup: any;
    const Probe = defineComponent({
      setup() {
        injectedPopup = useFormPopup(false);
        return () => h('div', { class: 'popup-probe' });
      },
    });

    const wrapper = mount(ProForm, {
      props: { form },
      slots: { default: () => h(Probe) },
      global: { stubs: { transition: false, teleport: true } },
    });
    await flushPromises();
    expect(wrapper.find('.popup-probe').exists()).toBe(true);

    // 判别点：子组件拿到的弹层写入落到 :form 实例，而非 ProForm 内部兜底实例
    injectedPopup.open({ path: 'city', value: ['Hangzhou'] });
    await flushPromises();
    expect(form.formPopup.visible.value).toBe(true);
    expect(asInternal(form.formPopup)._popupFieldPath.value).toBe('city');
    // 页面上的共享弹层同步展开
    expect(wrapper.findComponent({ name: 'VanPopup' }).props('show')).toBe(
      true
    );

    injectedPopup.dispose();
    await flushPromises();
    expect(form.formPopup.visible.value).toBe(false);
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // VP-V16 [判别]: 跨字段打开弹层时，自动重置回默认属性，杜绝跨字段属性泄漏
  // ----------------------------------------------------
  it('VP-V16 [判别]: 跨字段打开弹层时，自动重置回默认属性，杜绝跨字段属性泄漏', () => {
    const popup = useFormPopup(true);
    expect(popup.config.value.position).toBeUndefined();
    expect(popup.config.value.round).toBeUndefined();

    // 字段 A 配置了自定义属性
    popup.open({
      path: 'fieldA',
      value: 'valA',
      config: { position: 'top', round: false },
    });
    expect(popup.config.value.position).toBe('top');
    expect(popup.config.value.round).toBe(false);

    // 字段 B 没有覆盖配置，单次属性被重置，Provider/DEFAULT 由 FieldPopup 承接
    popup.open({ path: 'fieldB', value: 'valB' });
    expect(popup.config.value.position).toBeUndefined();
    expect(popup.config.value.round).toBeUndefined();
  });

  // ----------------------------------------------------
  // PU-01 [判别]: 弹层确认清空值时，能正确写回 undefined/null
  // ----------------------------------------------------
  it('PU-01 [判别]: 弹层确认清空值时，能正确写回 undefined/null', async () => {
    const form = useForm(
      {
        city: 'Hangzhou',
      },
      [
        {
          path: 'city',
          component: 'picker',
          popup: true,
        },
      ]
    );

    const wrapper = mount(ProForm, {
      props: { form },
      global: { stubs: { transition: false, teleport: true } },
    });

    await flushPromises();

    // 模拟打开弹层
    form.formPopup.open({
      path: 'city',
      value: 'Hangzhou',
      onConfirm: draft => form.setFormData('city', draft),
    });
    expect(form.formPopup.visible.value).toBe(true);

    // 在弹层中将值清空为 undefined
    form.formPopup.updateValue(undefined);

    // 模拟触发确认事件（通过 BaseField 中的 confirm 回调写回）
    const fieldComp = wrapper.findComponent({ name: 'BaseField' });
    const computedProps = (fieldComp.vm as any).getComponentComputedProps();
    computedProps.onConfirm?.();

    await flushPromises();
    expect(form.getFormData('city')).toBeUndefined();
    expect(form.formPopup.visible.value).toBe(false);
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // VP-V11 [判别]: 多字段列表头部增删经 keyed diff 后，仅被点击实例激活弹层内容
  // ----------------------------------------------------
  it('VP-V11 [判别]: 多字段列表头部增删经 keyed diff 后，仅被点击实例激活弹层内容', async () => {
    const form = useForm(
      {
        city: ['Hangzhou'],
        area: ['Zhejiang'],
      },
      [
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
      ]
    );

    const wrapper = mount(ProForm, {
      props: { form },
      attachTo: document.body,
      global: { stubs: { transition: false } },
    });

    await flushPromises();

    const fields = wrapper.findAllComponents(VanField);
    expect(fields.length).toBe(2);
    const areaInputBefore = fields[1].element.querySelector('input');

    // 点击第二个字段
    await fields[1].trigger('click');
    await flushPromises();

    expect(asInternal(form.formPopup)._popupFieldPath.value).toBe('area');
    const clickedUid = (
      wrapper.findAllComponents({ name: 'BaseField' })[1].vm as any
    ).$.uid;
    expect(asInternal(form.formPopup)._activeFieldId.value).toBe(clickedUid);
    // 仅被点击实例激活弹层内容
    expect(wrapper.findAll('.van-picker')).toHaveLength(1);

    // 头部插入新字段：触发 keyed diff 的 map 分支
    form.prependField('city', {
      path: 'country',
      label: '国家',
      component: 'field',
    } as any);
    await flushPromises();

    expect(
      wrapper.findAllComponents(VanField).map(f => f.props('label'))
    ).toEqual(['国家', '城市', '地区']);
    // 判别点：地区字段的输入节点随 key 迁移保留，未被错位复用
    const areaFieldAfter = wrapper
      .findAllComponents(VanField)
      .find(f => f.props('label') === '地区')!;
    expect(areaFieldAfter.element.querySelector('input')).toBe(areaInputBefore);
    // 弹层内容仍仅一份，字段归属未被列表增删改写
    expect(wrapper.findAll('.van-picker')).toHaveLength(1);
    expect(asInternal(form.formPopup)._activeFieldId.value).toBe(clickedUid);

    wrapper.unmount();
  });

  // ----------------------------------------------------
  // POP-01: config 仅对当前打开生效，updateConfig 修改当前配置
  // ----------------------------------------------------
  it('POP-01: config 仅对当前打开生效，updateConfig 修改当前配置', () => {
    const popup = useFormPopup(true);
    expect(popup.config.value).toEqual({});

    // idle 下 updateConfig 不产生持久配置
    popup.updateConfig({ position: 'top' });
    expect(popup.config.value).toEqual({});

    popup.open({
      path: 'fieldA',
      value: 'valA',
      config: { position: 'top', closeOnClickOverlay: false },
    });
    expect(popup.config.value.position).toBe('top');
    expect(popup.config.value.closeOnClickOverlay).toBe(false);

    popup.updateConfig({ position: 'bottom' });
    expect(popup.config.value.position).toBe('bottom');
    expect(popup.config.value.closeOnClickOverlay).toBe(false);

    // 下一次 open 不继承上次配置
    popup.open({ path: 'fieldB', value: 'valB' });
    expect(popup.config.value).toEqual({});

    popup.open({
      path: 'fieldC',
      value: 'valC',
      config: { position: 'right' },
    });
    expect(popup.config.value.position).toBe('right');

    popup.cancel();
    expect(popup.config.value.position).toBe('right');
    asInternal(popup)._finishClose();
    expect(popup.config.value).toEqual({});
  });

  // ----------------------------------------------------
  // M10 [判别]: useForm(false) 与 useFormPopup(false) 孤立调用安全回退
  // ----------------------------------------------------
  it('M10 [判别]: useForm(false) 在无注入上下文时回退根实例，仍正确补挂 formPopup', () => {
    const form = useForm(false);
    expect(form).toBeDefined();
    expect(form.formPopup).toBeDefined();
    expect(form.formPopup.visible.value).toBe(false);
    form.formPopup.open({ path: 'address', value: '330000' });
    expect(form.formPopup.visible.value).toBe(true);
    expect(asInternal(form.formPopup)._popupFieldPath.value).toBe('address');
  });

  it('M11 [判别]: useFormPopup(false) 在无注入上下文时发出告警并安全回退创建独立弹层', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const popup = useFormPopup(false);
    expect(popup).toBeDefined();
    expect(popup.visible.value).toBe(false);
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining(
        '[useFormPopup] root=false 但未找到注入的父弹层实例'
      )
    );
    warnSpy.mockRestore();
  });

  // ----------------------------------------------------
  // VP-V14 [判别]: 弹层字段归属标识与字段组件实例 uid 恒等
  // ----------------------------------------------------
  it('VP-V14 [判别]: 弹层字段归属标识与字段组件实例 uid 恒等', async () => {
    const form = useForm({ city: 'Hangzhou' }, [
      { path: 'city', label: '城市', component: 'picker', popup: true },
    ]);
    const w = mount(ProForm, {
      props: { form },
      global: { stubs: { transition: false, teleport: true } },
    });
    await flushPromises();

    const fieldComp = w.findComponent({ name: 'BaseField' });
    await w.findComponent(VanField).trigger('click');
    await flushPromises();

    expect(form.formPopup.visible.value).toBe(true);
    // 判别：归属标识直接取组件实例 uid，而非模块级自增计数器
    expect(asInternal(form.formPopup)._activeFieldId.value).toBe(
      (fieldComp.vm as any).$.uid
    );
    w.unmount();
  });

  // ----------------------------------------------------
  // VP-V17 [判别]: 首开时弹层内容经真实 defer Teleport 挂载到内容容器
  // ----------------------------------------------------
  it('VP-V17 [判别]: 首开时弹层内容经真实 defer Teleport 挂载到内容容器', async () => {
    const form = useForm({ city: ['Hangzhou'] }, [
      {
        path: 'city',
        label: '城市',
        component: 'picker',
        popup: true,
        columns: [{ text: '杭州', value: 'Hangzhou' }],
      },
    ]);
    const w = mount(ProForm, {
      props: { form },
      attachTo: document.body,
      global: { stubs: { transition: false } },
    });
    await flushPromises();

    expect(asInternal(form.formPopup)._contentEl.value).toBeUndefined();

    await w.findComponent(VanField).trigger('click');
    await flushPromises();

    const target = asInternal(form.formPopup)._contentEl.value;
    expect(target).toBeInstanceOf(HTMLElement);
    const picker = w.findComponent({ name: 'VanPicker' });
    expect(picker.exists()).toBe(true);
    expect(target!.contains(picker.element)).toBe(true);
    w.unmount();
  });

  it('dispose 静默关闭不触发 onClose，cancel 触发 onClose', () => {
    const popup = useFormPopup(true);
    const closed = vi.fn();

    popup.open({ path: 'a', value: 1, onClose: closed });
    popup.dispose();
    expect(popup.visible.value).toBe(false);
    expect(closed).not.toHaveBeenCalled();

    popup.open({ path: 'a', value: 1, onClose: closed });
    popup.cancel();
    expect(popup.visible.value).toBe(false);
    expect(closed).toHaveBeenCalledTimes(1);
  });

  it('关闭后保留内容直到宿主关闭动画结束', () => {
    const popup = useFormPopup(true);
    popup.open({ path: 'a', value: 1 });
    popup.cancel();

    expect(popup.visible.value).toBe(false);
    expect(asInternal(popup)._phase.value).toBe('closing');
    expect(asInternal(popup)._popupFieldPath.value).toBe('a');
    expect(popup.value.value).toBe(1);

    asInternal(popup)._finishClose();
    expect(asInternal(popup)._phase.value).toBe('idle');
    expect(asInternal(popup)._popupFieldPath.value).toBeUndefined();
    expect(popup.value.value).toBeUndefined();

    asInternal(popup)._openField({ path: 'b', value: 2, fieldId: 'b-field' });
    expect(asInternal(popup)._phase.value).toBe('open');
    expect(asInternal(popup)._popupFieldPath.value).toBe('b');
    expect(asInternal(popup)._activeFieldId.value).toBe('b-field');

    popup.dispose();
    expect(asInternal(popup)._phase.value).toBe('idle');
    expect(asInternal(popup)._popupFieldPath.value).toBeUndefined();
    expect(asInternal(popup)._activeFieldId.value).toBeUndefined();
  });

  // ----------------------------------------------------
  // POP-02: 单一 config 同时承载宿主属性与语义配置
  // ----------------------------------------------------
  it('POP-02: 单一 config 同时承载宿主属性与语义配置', () => {
    const popup = useFormPopup(true);
    popup.open({
      path: 'city',
      value: ['a'],
      config: {
        title: '选择城市',
        confirmText: '完成',
        position: 'top',
        round: false,
      },
    });

    expect(popup.config.value).toMatchObject({
      title: '选择城市',
      confirmText: '完成',
      position: 'top',
      round: false,
    });

    popup.open({ path: 'other' });
    expect(popup.config.value).toEqual({});
    expect(popup.config.value.position).toBeUndefined();
  });

  // ----------------------------------------------------
  // POP-03: 关闭期间保留内容，宿主关闭动画结束后清理
  // ----------------------------------------------------
  it('POP-03: 关闭期间保留内容，finishClose 后清理', () => {
    const popup = useFormPopup(true);
    popup.open({
      path: 'city',
      value: ['a'],
      config: { title: '选择城市', position: 'top' },
    });
    popup.cancel();

    expect(popup.visible.value).toBe(false);
    expect(asInternal(popup)._phase.value).toBe('closing');
    expect(asInternal(popup)._popupFieldPath.value).toBe('city');
    expect(popup.value.value).toEqual(['a']);
    expect(popup.config.value).toEqual({
      title: '选择城市',
      position: 'top',
    });

    asInternal(popup)._finishClose();
    expect(asInternal(popup)._phase.value).toBe('idle');
    expect(asInternal(popup)._popupFieldPath.value).toBeUndefined();
    expect(popup.value.value).toBeUndefined();
    expect(popup.config.value).toEqual({});

    popup.open({ path: 'other', value: [] });
    expect(asInternal(popup)._phase.value).toBe('open');
    expect(popup.value.value).toEqual([]);
    expect(popup.config.value).toEqual({});
    popup.dispose();
  });

  // ----------------------------------------------------
  // FPC-27 [判别]: idle 下取消/确认不进入 closing，finishClose 幂等
  // ----------------------------------------------------
  it('FPC-27 [判别]: idle 下 cancel/confirm 为 no-op，finishClose 幂等', () => {
    const popup = useFormPopup(true);
    const closed = vi.fn();
    expect(asInternal(popup)._phase.value).toBe('idle');
    popup.cancel();
    popup.confirm();
    asInternal(popup)._finishClose();
    expect(asInternal(popup)._phase.value).toBe('idle');
    expect(closed).not.toHaveBeenCalled();
  });
  // ----------------------------------------------------
  // VP-V30 [判别]: updateValue 仅 open 阶段生效
  // ----------------------------------------------------
  it('VP-V30 [判别]: updateValue 在 idle / closing 阶段 no-op', () => {
    const popup = useFormPopup(true);
    popup.updateValue(['idle']);
    expect(popup.value.value).toBeUndefined();

    popup.open({ path: 'address', value: ['initial'] });
    popup.updateValue(['next']);
    expect(popup.value.value).toEqual(['next']);
    popup.dispose();
    expect(popup.value.value).toBeUndefined();

    popup.updateValue(['closed']);
    expect(popup.value.value).toBeUndefined();
  });
});
