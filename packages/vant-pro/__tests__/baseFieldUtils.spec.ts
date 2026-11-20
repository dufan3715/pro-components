import { describe, it, expect } from 'vitest';
import { computed } from 'vue';
import { getInitProps } from '../src/components/form/components/BaseField/utils';
import { useGroupFieldAttrs } from '../src/components/form/hooks/useGroupFieldAttrs';

describe('BaseField utils 与字段属性分组测试 (vant-pro)', () => {
  // ----------------------------------------------------
  // VP-F14 [判别]: getInitProps 透传 Provider 默认属性
  // ----------------------------------------------------
  it('VP-F14 [判别]: getInitProps 原样透传注入属性，非字符串组件不注入', () => {
    expect(
      getInitProps({ component: 'field' } as any, {
        placeholder: 'Provider placeholder',
        disabled: true,
      })
    ).toEqual({ placeholder: 'Provider placeholder', disabled: true });

    expect(getInitProps({ component: 'stepper' } as any, { min: 1 })).toEqual({
      min: 1,
    });

    expect(
      getInitProps({ component: { name: 'Custom' } } as any, { min: 1 })
    ).toEqual({});
  });

  // ----------------------------------------------------
  // VP-F15 [判别]: useGroupFieldAttrs 分组
  // ----------------------------------------------------
  it('VP-F15 [判别]: useGroupFieldAttrs 解析字段标识并剥离容器属性', () => {
    const container = { name: 'Section' };
    const childField = {
      path: 'user.child',
      label: '子项',
      component: 'field',
    };
    const firstField = {
      path: 'user.name',
      label: '用户名',
      placeholder: '请输入用户名',
      span: 12,
      extraProps: { internal: true },
      fieldContainer: container,
      hidden: false,
      fields: [childField],
      component: 'field',
    };
    const secondField = { name: 'nickname', label: '昵称', component: 'field' };

    const grouped = useGroupFieldAttrs(
      computed(() => [firstField, secondField]) as any
    ).value;

    // 标识解析：name 优先于 path；仅声明 path 的字段取 path
    expect(grouped.map(item => item.path)).toEqual(['user.name', 'nickname']);

    // 容器属性全部从 componentProps 剥离，其余字段属性原样下发
    expect(grouped[0].componentProps).toEqual({
      label: '用户名',
      placeholder: '请输入用户名',
      span: 12,
      component: 'field',
    });
    expect(grouped[1].componentProps).toEqual({
      label: '昵称',
      component: 'field',
    });
    expect(grouped[0].fieldContainer).toBe(container);

    // 原始字段引用保留
    expect(grouped[0].rawField).toBe(firstField);
  });
});
