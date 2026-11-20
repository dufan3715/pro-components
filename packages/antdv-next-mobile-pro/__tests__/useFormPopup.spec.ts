import { describe, expect, it, vi } from 'vitest';
import { useFormPopup } from '../src/components/form/hooks/useFormPopup';
import { asInternal } from './helpers/internal';

describe('移动端 FormPopup API', () => {
  // POP-04: 单一 config、当前打开配置更新与关闭清理
  it('POP-04: 单一 config、updateConfig 当前更新与关闭清理', () => {
    const popup = useFormPopup(true);
    popup.open({
      path: 'city',
      value: ['a'],
      config: {
        title: '选择城市',
        placement: 'top',
        maskClosable: false,
      } as any,
    });

    expect(popup.config.value).toMatchObject({
      title: '选择城市',
      placement: 'top',
      maskClosable: false,
    });

    popup.updateConfig({ placement: 'bottom', round: false });
    expect(popup.config.value).toMatchObject({
      title: '选择城市',
      placement: 'bottom',
      maskClosable: false,
      round: false,
    });

    popup.open({
      path: 'other',
      value: ['b'],
      config: { title: '其他城市', placement: 'right' } as any,
    });
    expect(popup.config.value).toMatchObject({
      title: '其他城市',
      placement: 'right',
    });
    expect(popup.config.value.round).toBeUndefined();

    popup.cancel();
    expect(popup.visible.value).toBe(false);
    expect(asInternal(popup)._phase.value).toBe('closing');
    expect(popup.config.value).toMatchObject({
      title: '其他城市',
      placement: 'right',
    });

    asInternal(popup)._finishClose();
    expect(asInternal(popup)._phase.value).toBe('idle');
    expect(popup.config.value).toEqual({});

    popup.dispose();
    expect(popup.value.value).toBeUndefined();
    expect(popup.config.value).toEqual({});
  });

  // AMP-108 [判别]: idle 下 cancel/confirm 为 no-op，finishClose 幂等
  it('AMP-108 [判别]: idle 下 cancel/confirm 为 no-op，finishClose 幂等', () => {
    const popup = useFormPopup(true);
    expect(asInternal(popup)._phase.value).toBe('idle');
    popup.cancel();
    popup.confirm();
    asInternal(popup)._finishClose();
    expect(asInternal(popup)._phase.value).toBe('idle');
  });

  // AMP-114 [判别]: onConfirm/onClose 回调与当前配置更新
  it('AMP-114 [判别]: onConfirm/onClose 回调与当前配置更新', () => {
    const popup = useFormPopup(true);
    const confirmed: any[] = [];
    const closed = vi.fn();
    popup.open({
      path: 'city',
      value: ['a'],
      config: { placement: 'top' },
      onConfirm: value => confirmed.push(value),
      onClose: closed,
    });
    popup.updateConfig({ placement: 'bottom' });
    expect(popup.config.value.placement).toBe('bottom');

    popup.confirm();
    expect(confirmed).toEqual([['a']]);
    expect(closed).toHaveBeenCalledTimes(1);
    asInternal(popup)._finishClose();
    expect(popup.config.value).toEqual({});
  });
  // ----------------------------------------------------
  // AMP-V16 [判别]: updateValue 仅 open 阶段生效
  // ----------------------------------------------------
  it('AMP-V16 [判别]: updateValue 在 idle / closed 阶段 no-op', () => {
    const popup = useFormPopup(true);
    popup.updateValue(['idle']);
    expect(popup.value.value).toBeUndefined();

    popup.open({ path: 'city', value: ['initial'] });
    popup.updateValue(['next']);
    expect(popup.value.value).toEqual(['next']);
    popup.dispose();
    expect(popup.value.value).toBeUndefined();

    popup.updateValue(['closed']);
    expect(popup.value.value).toBeUndefined();
  });
});
