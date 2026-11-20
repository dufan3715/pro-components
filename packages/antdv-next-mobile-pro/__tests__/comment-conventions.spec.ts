/**
 * 注释规范契约回归 —— 锁定 mobile 适配层注释与公开文档口径
 *
 * @description
 * 断言适配层注释为行为陈述、注释规范审计无缺口，并锁定 Provider 注入边界与字段样式类型的文档同步。
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { auditPackage } from '../../../scripts/check-jsdoc-hover';

const read = (path: string) => readFileSync(resolve(__dirname, path), 'utf-8');

const providerTypes = read(
  '../src/components/component-provider/types/index.ts'
);
const providerConstants = read(
  '../src/components/component-provider/constants/index.ts'
);

const sources = {
  slotComponent: read(
    '../src/components/form/components/SlotComponent/index.vue'
  ),
  baseFormItem: read(
    '../src/components/form/components/BaseFormItems/index.vue'
  ),
  baseFormRow: read('../src/components/form/components/BaseFormItem/index.vue'),
  baseField: read('../src/components/form/components/BaseField/index.vue'),
  proForm: read('../src/components/form/components/ProForm/index.vue'),
};

describe('注释规范契约 · antdv-next-mobile-pro', () => {
  // ----------------------------------------------------
  // MCD-01 [判别]: 实现手段 / 动机表述缺席，行为陈述在场
  // ----------------------------------------------------
  it('MCD-01 [判别]: 实现手段与动机表述不出现在适配层注释中，行为陈述在场', () => {
    const banned = [
      '不可枚举：不进入 Object.keys / spread，不随字段配置透传',
      'shallowRef 形态，computed 内经 .value 读取建立依赖',
      'slots 以 shallowRef 注入，组件每次更新后触发通知',
    ];
    for (const [name, source] of Object.entries(sources)) {
      for (const phrase of banned) {
        expect(source, `${name} 命中禁用表述：${phrase}`).not.toContain(phrase);
      }
    }

    expect(sources.baseFormItem).toContain(
      '访问器仅用于字段对象读取，不参与属性遍历与字段配置透传'
    );
    expect(sources.baseField).toContain(
      '从 ProForm 插槽注入的 slots 集合（优先级最高）'
    );
    expect(sources.proForm).toContain(
      '向深层 BaseField 提供 ProForm 的具名插槽'
    );
  });

  // ----------------------------------------------------
  // MCD-02 [判别]: SlotComponent 以行为陈述说明渲染判定
  // ----------------------------------------------------
  it('MCD-02 [判别]: SlotComponent 的渲染判定与文本分支有行为注释', () => {
    expect(sources.slotComponent).toContain(
      '可组件化渲染判定：VNode / 函数（含函数式组件）/ 组件定义对象'
    );
    expect(sources.slotComponent).toContain('const isRenderable');
    expect(sources.slotComponent).not.toContain('isVNode');
  });

  // ----------------------------------------------------
  // MCD-03 [判别]: Provider 注入面边界在类型与运行期清单同键
  // ----------------------------------------------------
  it('MCD-03 [判别]: pro-form 的 form / model 不可注入在类型与清单同步', () => {
    expect(providerTypes).toContain("Omit<ProFormProps, 'form' | 'model'>");
    expect(providerTypes).toContain(
      'ComponentVars = Partial<RequiredComponentVars>'
    );
    expect(providerTypes).toContain('不参与全局注入');
    expect(providerConstants).toContain("ignoreProps: ['form', 'model'],");
    expect(providerConstants).not.toContain('IGNORE_PROPS');
    expect(providerConstants).toContain('不接受 Provider 注入的键');
  });

  // ----------------------------------------------------
  // MCD-04 [判别]: 字段样式类名/样式的文档类型列与公开类型面一致
  // ----------------------------------------------------
  it('MCD-04 [判别]: 字段样式类名与样式记为宿主类型', () => {
    const docs = read(
      '../../../docs/antdv-next-mobile-pro/components/pro-form/index.md'
    );
    for (const key of ['componentClass']) {
      expect(docs, `docs 的 ${key} 未记 ClassValue`).toMatch(
        new RegExp(`\`${key}\`[^\\n]*\`ClassValue\``)
      );
      expect(docs, `docs 的 ${key} 仍以 any 记档`).not.toMatch(
        new RegExp(`\`${key}\`[^\\n]*\`any\``)
      );
    }
    for (const key of ['componentStyle']) {
      expect(docs, `docs 的 ${key} 未记 StyleValue`).toMatch(
        new RegExp(`\`${key}\`[^\\n]*\`StyleValue\``)
      );
    }
  });

  // ----------------------------------------------------
  // MCD-05 [判别]: 包内 TS / Vue 导出符号均有可见 JSDoc 摘要
  // ----------------------------------------------------
  it('MCD-05 [判别]: 导出符号的 JSDoc 首行为摘要文本，无缺口', () => {
    const { tagOnly, missing, vue } = auditPackage('antdv-next-mobile-pro', {
      repoRoot: resolve(__dirname, '../../..'),
    });
    expect(
      tagOnly,
      `仅含标签（悬浮主体为空）：\n${tagOnly.join('\n')}`
    ).toEqual([]);
    expect(missing, `无 JSDoc（悬浮为空）：\n${missing.join('\n')}`).toEqual(
      []
    );
    expect(vue, `无 JSDoc 头块的 .vue：\n${vue.join('\n')}`).toEqual([]);
  }, 120_000);

  // ----------------------------------------------------
  // MCD-06 [判别]: 单字段行与字段列表组件同时受注释契约覆盖
  // ----------------------------------------------------
  it('MCD-06 [判别]: BaseFormItem / BaseFormItems 的头块 JSDoc 同时受契约覆盖', () => {
    expect(sources.baseFormRow).toContain('单字段行渲染组件');
    expect(sources.baseFormRow).toContain('@component BaseFormItem');
    expect(sources.baseFormItem).toContain('@component BaseFormItems');
  });
});
