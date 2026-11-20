import { describe, expect, it } from 'vitest';
import { defaultDisplayValue } from '../src/components/form/utils/defaultDisplay';

describe('默认展示文本', () => {
  // VP-F71 [判别]: 已知选择类组件按值形状解析
  it('VP-F71 [判别]: date/time/picker/cascader/area 默认展示', () => {
    expect(defaultDisplayValue('date-picker', ['2025', '01', '02'])).toBe(
      '2025-01-02'
    );
    expect(defaultDisplayValue('time-picker', ['09', '30'])).toBe('09:30');

    const columns = [
      { text: '本科', value: 'bachelor' },
      { text: '硕士', value: 'master' },
    ];
    expect(defaultDisplayValue('picker', ['bachelor'], { columns })).toBe(
      '本科'
    );

    const cascader = [
      {
        text: '浙江',
        value: 'zj',
        children: [{ text: '杭州', value: 'hz' }],
      },
    ];
    expect(
      defaultDisplayValue('cascader', ['zj', 'hz'], { options: cascader })
    ).toBe('浙江 / 杭州');
    expect(defaultDisplayValue('cascader', 'hz', { options: cascader })).toBe(
      '浙江 / 杭州'
    );

    const areaList = {
      province_list: { '110000': '北京市' },
      city_list: { '110100': '北京市' },
      county_list: { '110101': '东城区' },
    };
    expect(
      defaultDisplayValue('area', ['110000', '110100', '110101'], {
        areaList,
      })
    ).toBe('北京市 / 北京市 / 东城区');
    expect(defaultDisplayValue('area', '110101', { areaList })).toBe(
      '北京市 / 北京市 / 东城区'
    );
    expect(defaultDisplayValue('area', ['110101'], { areaList })).toBe(
      '北京市 / 北京市 / 东城区'
    );
    expect(defaultDisplayValue('area', '110100', { areaList })).toBe(
      '北京市 / 北京市'
    );

    expect(defaultDisplayValue('picker', ['missing'], { columns })).toBe(
      undefined
    );
    expect(defaultDisplayValue('unknown', ['a'])).toBe(undefined);
  });
});
