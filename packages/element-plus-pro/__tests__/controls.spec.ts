import { describe, it, expect, vi } from 'vitest';
import { computed, defineComponent, h, isRef, ref, toRaw } from 'vue';
import { mount } from '@vue/test-utils';
import SizeControl from '../src/components/table/components/SizeControl.vue';
import ColumnControl from '../src/components/table/components/ColumnControl.vue';
import ProComponentProvider from '../src/components/component-provider/components/index.vue';
import ProForm from '../src/components/form/components/ProForm/index.vue';
import { useTable } from '../src/components/table/hooks/useTable';
import { useForm } from '../src/components/form/hooks/useForm';
import { flushPromises } from './helpers/mount';
import { createBasicColumns } from './helpers/fixtures';
import ProTable from '../src/components/table/components/ProTable.vue';
import { ElConfigProvider, ElInput, ElDropdown } from 'element-plus';

describe('控制组件与全局 Provider 测试', () => {
  // ----------------------------------------------------
  // SC-A13 [判别]: SizeControl 挂载时不静默回写父级 v-model
  // ----------------------------------------------------
  it('SC-A13 [判别]: SizeControl 挂载时不静默向父级发出 update:size 事件', async () => {
    const onUpdateSize = vi.fn();

    const wrapper = mount(SizeControl, {
      props: {
        'onUpdate:size': onUpdateSize,
      },
      global: { stubs: { transition: false } },
    });

    await flushPromises();

    // 关键判别点：挂载期保持静默，不污染父级未绑定的状态
    expect(onUpdateSize).not.toHaveBeenCalled();

    wrapper.unmount();
  });

  // ----------------------------------------------------
  // SC-01: SizeControl 尺寸切换菜单交互
  // ----------------------------------------------------
  it('SC-01: 点击尺寸菜单项触发 update:size 事件', async () => {
    let currentSize: any = 'large';

    const wrapper = mount(SizeControl, {
      props: {
        size: currentSize,
        'onUpdate:size': (val: any) => {
          currentSize = val;
        },
      },
      global: { stubs: { transition: false } },
    });

    await flushPromises();

    // 触发内部 dropdown command
    const dropdown = wrapper.findComponent(ElDropdown);
    expect(dropdown.exists()).toBe(true);
    await dropdown.vm.$emit('command', 'small');
    expect(currentSize).toBe('small');

    wrapper.unmount();
  });

  // ----------------------------------------------------
  // CC-03 [判别]: 空字符串 key 回退 prop，列控与渲染口径一致
  // ----------------------------------------------------
  it('CC-03 [判别]: key 为空字符串的列按 prop 进入列控面板', async () => {
    const table = useTable({
      columns: [
        { key: '', prop: 'name', label: '姓名' },
        { key: 'age', prop: 'age', label: '年龄' },
      ],
      data: [],
    });

    const wrapper = mount(ColumnControl, {
      props: { columns: table.columns.value, table },
      global: { stubs: { transition: false } },
    });
    await flushPromises();

    const vm = wrapper.vm as any;
    // 判别点：空 key 列不被列控丢弃，标识回退为 prop
    expect(vm.checkedColumnsOptions.map((opt: any) => opt.value)).toEqual([
      'name',
      'age',
    ]);
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // CC-03b [判别]: 括号 key 回写保持原始形态，能命中 core 的 key 匹配
  // ----------------------------------------------------
  it('CC-03b [判别]: 括号路径 key 勾选回写仍命中原始列', async () => {
    const table = useTable({
      columns: [{ key: 'tags[0]', label: '标签', hidden: false }] as any,
      data: [],
    });
    const wrapper = mount(ColumnControl, {
      props: { columns: table.columns.value, table },
      global: { stubs: { transition: false } },
    });
    await flushPromises();

    const vm = wrapper.vm as any;
    vm.checkedColumnKeys = [];
    await flushPromises();

    expect(table.columns.value[0].hidden).toBe(true);
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // CC-01 [判别]: disabledKeys 列强制展示且不可取消，清空勾选仅写翻转列
  // ----------------------------------------------------
  it('CC-01 [判别]: disabledKeys 列强制展示且不可取消勾选，清空勾选仅写入状态翻转的列', async () => {
    const table = useTable({
      columns: [
        { prop: 'a', label: 'A', hidden: true },
        { prop: 'b', label: 'B' },
        { prop: 'c', label: 'C' },
      ] as any,
      data: [],
    });

    const wrapper = mount(ColumnControl, {
      props: {
        columns: table.columns.value,
        table,
        columnControl: { disabledKeys: ['a'] },
      },
      global: { stubs: { transition: false } },
    });

    await flushPromises();

    try {
      const vm = wrapper.vm as any;

      // 判别点 1：初始 hidden 的列被 disabledKeys 强制置为展示，且选项标记 disabled + checked
      expect(table.columns.value.find(c => c.key === 'a')?.hidden).toBe(false);
      expect(
        vm.checkedColumnsOptions.find((opt: any) => opt.value === 'a')
      ).toMatchObject({ checked: true, disabled: true });
      expect(vm.checkedColumnKeys).toEqual(['a', 'b', 'c']);

      // 判别点 2：清空勾选时仅写状态翻转的列，disabled 列被跳过
      const setColumnCalls: string[] = [];
      const rawSetColumn = table.setColumn.bind(table);
      (table as any).setColumn = (key: any, column: any, opts?: any) => {
        setColumnCalls.push(String(key));
        return rawSetColumn(key, column, opts);
      };
      vm.checkedColumnKeys = [];
      await flushPromises();
      expect(setColumnCalls).toEqual(['b', 'c']);
      expect(table.columns.value.find(c => c.key === 'a')?.hidden).toBe(false);
      expect(table.columns.value.find(c => c.key === 'b')?.hidden).toBe(true);
      expect(table.columns.value.find(c => c.key === 'c')?.hidden).toBe(true);
      // 全选/半选状态随可勾选列同步更新
      expect(vm.checkAll).toBe(false);
      expect(vm.indeterminate).toBe(false);
    } finally {
      wrapper.unmount();
    }
  });

  // ----------------------------------------------------
  // CC-02: ColumnControl excludedKeys 排除列
  // ----------------------------------------------------
  it('CC-02: excludedKeys 中指定的列不在控制列表项中生成', async () => {
    const table = useTable({
      columns: [
        { prop: 'id', label: 'ID' },
        { prop: 'name', label: '姓名' },
        { prop: 'secret', label: '机密列' },
      ],
      data: [],
    });

    const wrapper = mount(ColumnControl, {
      props: {
        columns: table.columns.value,
        table,
        columnControl: {
          excludedKeys: ['secret'],
        },
      },
      global: { stubs: { transition: false } },
    });

    await flushPromises();

    // 验证 checkedColumnsOptions 已经排除了 secret 列，且默认排除 __INDEX__ 序号列
    const vm = wrapper.vm as any;
    expect(
      vm.checkedColumnsOptions.some((opt: any) => opt.value === 'secret')
    ).toBe(false);
    expect(
      vm.checkedColumnsOptions.some((opt: any) => opt.value === '__INDEX__')
    ).toBe(false);
    expect(
      vm.checkedColumnsOptions.some((opt: any) => opt.value === 'name')
    ).toBe(true);

    wrapper.unmount();
  });

  // ----------------------------------------------------
  // CC-A1 [判别]: ColumnControl 列标题 VNode/函数时安全降级，且 labels 优先
  // ----------------------------------------------------
  it('CC-A1 [判别]: ColumnControl 列标题为 VNode 时安全降级不产生 [object Object]，且 labels 配置优先', async () => {
    const table = useTable({
      columns: [
        {
          prop: 'vnodeCol',
          label: h('span', { class: 'custom-header' }, '自定义表头'),
        } as any,
        { prop: 'fnCol', label: () => '函数表头' } as any,
        { key: 'customAlias', label: '原标题' } as any,
        { key: 'noPropOrLabel' } as any,
      ],
      data: [],
    });

    const wrapper = mount(ColumnControl, {
      props: {
        columns: table.columns.value,
        table,
        columnControl: {
          labels: {
            customAlias: '自定义别名',
          },
        },
      },
      global: { stubs: { transition: false } },
    });

    await flushPromises();

    const vm = wrapper.vm as any;
    const options = vm.checkedColumnsOptions;

    // VNode 列安全降级为 prop 名称，绝不为 [object Object]
    const vnodeOpt = options.find((o: any) => o.value === 'vnodeCol');
    expect(vnodeOpt?.label).toBe('vnodeCol');
    expect(vnodeOpt?.label).not.toContain('[object Object]');

    // 函数列安全降级为 prop 名称
    const fnOpt = options.find((o: any) => o.value === 'fnCol');
    expect(fnOpt?.label).toBe('fnCol');

    // labels 自定义别名优先覆盖
    const aliasOpt = options.find((o: any) => o.value === 'customAlias');
    expect(aliasOpt?.label).toBe('自定义别名');

    // 无 label 无 prop 列降级为 key
    const fallbackOpt = options.find((o: any) => o.value === 'noPropOrLabel');
    expect(fallbackOpt?.label).toBe('noPropOrLabel');

    wrapper.unmount();
  });

  // ----------------------------------------------------
  // CC-A2 [判别]: 无 key/prop 列不进入列控面板
  // ----------------------------------------------------
  it('CC-A2 [判别]: 无 key 且无 prop 的列不出现在列控面板选项中', async () => {
    // 直接传入未经理化的原始列配置（经 core useTable 的列会自动补齐 key）
    const wrapper = mount(ColumnControl, {
      props: {
        columns: [
          { prop: 'id', label: 'ID' },
          { label: '无键列' },
          { key: '', label: '空串键列' },
        ] as any,
      },
      global: { stubs: { transition: false } },
    });

    await flushPromises();

    const options = (wrapper.vm as any).checkedColumnsOptions;

    // 有 key 列正常出现
    expect(options.some((opt: any) => opt.value === 'id')).toBe(true);
    // 判别点：无键列不生成合成序号 key（__col_N）进入面板
    expect(
      options.some((opt: any) => String(opt.value).startsWith('__col_'))
    ).toBe(false);
    expect(options.length).toBe(1);

    wrapper.unmount();
  });

  // ----------------------------------------------------
  // PC-A1 [判别]: ProComponentProvider componentVars 动态修改响应式生效
  // ----------------------------------------------------
  it('PC-A1 [判别]: 运行期动态修改 Provider 的 componentVars，子组件立即响应新配置', async () => {
    const form = useForm({}, [{ path: 'username', component: 'input' }]);

    const currentPlaceholder = ref('初始占位符');

    const Parent = defineComponent({
      setup() {
        return () =>
          h(
            ProComponentProvider,
            {
              componentVars: {
                input: { placeholder: currentPlaceholder.value },
              },
            },
            {
              default: () => h(ProForm, { form }),
            }
          );
      },
    });

    const wrapper = mount(Parent, {
      global: { stubs: { transition: false } },
    });

    await flushPromises();
    const inputComp = wrapper.findComponent(ElInput);
    expect(inputComp.props('placeholder')).toBe('初始占位符');

    // 动态修改 componentVars
    currentPlaceholder.value = '更新后的占位符';
    await flushPromises();

    expect(inputComp.props('placeholder')).toBe('更新后的占位符');
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // PC-02: 自定义 componentMap 替换内置组件
  // ----------------------------------------------------
  it('PC-02: 通过 componentMap 能够将内置组件替换为自定义组件', async () => {
    const CustomInput = defineComponent({
      props: ['modelValue'],
      setup(props) {
        return () => h('div', { class: 'brand-new-input' }, props.modelValue);
      },
    });

    const form = useForm({ title: 'Hello' }, [
      { path: 'title', component: 'input' },
    ]);

    const wrapper = mount(ProComponentProvider, {
      props: {
        componentMap: {
          input: CustomInput,
        },
      },
      slots: {
        default: () => h(ProForm, { form }),
      },
      global: { stubs: { transition: false } },
    });

    await flushPromises();
    expect(wrapper.find('.brand-new-input').exists()).toBe(true);
    expect(wrapper.find('.brand-new-input').text()).toBe('Hello');
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // PC-03: locale 自定义覆盖
  // ----------------------------------------------------
  it('PC-03: 支持通过 locale prop 自定义覆盖多语言文案', async () => {
    const form = useForm({}, [{ path: 'name', component: 'input' }]);

    const wrapper = mount(ProComponentProvider, {
      props: {
        locale: {
          'input.placeholder': '自定义全局占位符',
        } as any,
      },
      slots: {
        default: () => h(ProForm, { form }),
      },
      global: { stubs: { transition: false } },
    });

    await flushPromises();
    const inputComp = wrapper.findComponent(ElInput);
    expect(inputComp.props('placeholder')).toBe('自定义全局占位符');
    wrapper.unmount();
  });

  // ----------------------------------------------------
  // PC-04: 动态扩展非内置 key 注入
  // ----------------------------------------------------
  it('PC-04: 支持在 componentVars 中注入扩展组件的自定义属性', async () => {
    const form = useForm({}, [
      { path: 'customTag', component: 'custom-tag-widget' as any },
    ]);

    const CustomWidget = defineComponent({
      props: ['colorTag'],
      setup(props) {
        return () => h('span', { class: 'custom-colored-tag' }, props.colorTag);
      },
    });

    const wrapper = mount(ProComponentProvider, {
      props: {
        componentMap: {
          'custom-tag-widget': CustomWidget,
        } as any,
        componentVars: {
          'custom-tag-widget': { colorTag: 'cyan-blue' },
        } as any,
      },
      slots: {
        default: () => h(ProForm, { form: form as any }),
      },
      global: { stubs: { transition: false } },
    });

    await flushPromises();
    expect(wrapper.find('.custom-colored-tag').text()).toBe('cyan-blue');
    wrapper.unmount();
  });
  // ----------------------------------------------------
  // CC-04 [判别]: 勾选操作仅写 hidden 真实翻转的列，未变化列不被重写
  // ----------------------------------------------------
  it('CC-04 [判别]: 勾选/取消单列时仅该列触发 setColumn，其余列不被写入', async () => {
    const table = useTable({
      columns: [
        { prop: 'a', label: 'A' },
        { prop: 'b', label: 'B' },
        { prop: 'c', label: 'C' },
      ],
      data: [],
    });
    // spy：包装 table.setColumn 计数
    const setColumnCalls: string[] = [];
    const rawSetColumn = table.setColumn.bind(table);
    (table as any).setColumn = (key: any, column: any, opts?: any) => {
      setColumnCalls.push(String(key));
      return rawSetColumn(key, column, opts);
    };

    const wrapper = mount(ColumnControl, {
      props: { columns: table.columns.value, table },
      global: { stubs: { transition: false } },
    });
    await flushPromises();
    const vm = wrapper.vm as any;

    // 场景1：取消勾选列 b —— 旧实现会对 a/b/c 全部 setColumn，新实现仅写 b
    setColumnCalls.length = 0;
    vm.checkedColumnKeys = vm.checkedColumnKeys.filter(
      (k: string) => k !== 'b'
    );
    await flushPromises();
    expect(setColumnCalls).toEqual(['b']);
    expect(table.columns.value.find(c => c.key === 'b')?.hidden).toBe(true);
    expect(table.columns.value.find(c => c.key === 'a')?.hidden).toBeFalsy();

    // 场景2：恢复勾选 b —— 仅写 b
    setColumnCalls.length = 0;
    vm.checkedColumnKeys = [...vm.checkedColumnKeys, 'b'];
    await flushPromises();
    expect(setColumnCalls).toEqual(['b']);
    expect(table.columns.value.find(c => c.key === 'b')?.hidden).toBeFalsy();

    // 场景3：写入与当前一致的状态 —— 零写入（幂等无副作用）
    setColumnCalls.length = 0;
    vm.checkedColumnKeys = [...vm.checkedColumnKeys];
    await flushPromises();
    expect(setColumnCalls).toEqual([]);

    wrapper.unmount();
  });

  // ----------------------------------------------------
  // SC-A14 [判别]: SizeControl 高亮项与表格实际使用的尺寸一致
  // ----------------------------------------------------
  it('SC-A14 [判别]: 高亮项等于表格有效尺寸，Provider 注入不被拉回默认，回写优先于注入', async () => {
    const table = useTable({
      columns: createBasicColumns(),
      data: [],
    });
    const highlightOf = (wrapper: any) =>
      (wrapper.findComponent(SizeControl as any).vm as any).currentSize;

    // ① Provider 注入 size：本地 model 未绑定，高亮项跟随注入值
    const injected = mount(ProComponentProvider as any, {
      props: {
        componentVars: {
          'pro-table': { size: 'small', control: { sizeControl: true } },
        },
      },
      slots: { default: () => h(ProTable, { table }) },
      global: { stubs: { transition: false } },
    });
    await flushPromises();
    try {
      expect(injected.findComponent({ name: 'ElTable' }).props('size')).toBe(
        'small'
      );
      expect(highlightOf(injected)).toBe('small');

      // ② Provider 注入后经控件改尺寸：回写值优先于注入值，表格与高亮同步
      (injected.findComponent(SizeControl as any).vm as any).size = 'large';
      await flushPromises();
      expect(injected.findComponent({ name: 'ElTable' }).props('size')).toBe(
        'large'
      );
      expect(highlightOf(injected)).toBe('large');
    } finally {
      injected.unmount();
    }

    // ③ 显式绑定 size：高亮项跟随显式值
    const explicit = mount(ProTable as any, {
      props: { table, size: 'large', control: { sizeControl: true } },
      global: { stubs: { transition: false } },
    });
    await flushPromises();
    try {
      expect(explicit.findComponent({ name: 'ElTable' }).props('size')).toBe(
        'large'
      );
      expect(highlightOf(explicit)).toBe('large');
    } finally {
      explicit.unmount();
    }

    // ④ 宿主 ConfigProvider 尺寸兜底：未注入未绑定时高亮跟随宿主配置
    const hostConfigured = mount(
      defineComponent({
        setup: () => () =>
          h(
            ElConfigProvider,
            { size: 'small' },
            {
              default: () =>
                h(
                  ProComponentProvider,
                  {
                    componentVars: {
                      'pro-table': { control: { sizeControl: true } },
                    },
                  },
                  { default: () => h(ProTable, { table }) }
                ),
            }
          ),
      }) as any,
      { global: { stubs: { transition: false } } }
    );
    await flushPromises();
    try {
      expect(highlightOf(hostConfigured)).toBe('small');
    } finally {
      hostConfigured.unmount();
    }
  });

  // ----------------------------------------------------
  // PC-A2 [判别]: 嵌套空 Provider 继承外层 componentVars / componentMap / locale
  // ----------------------------------------------------
  it('PC-A2 [判别]: 嵌套空 Provider 继承外层 componentVars、componentMap 与 locale', async () => {
    const CustomInput = defineComponent({
      props: ['value', 'placeholder'],
      setup(props) {
        return () =>
          h('input', {
            class: 'nested-brand-input',
            value: props.value,
            placeholder: props.placeholder,
          });
      },
    });
    const form = useForm({ title: '' }, [
      { path: 'title', component: 'input' },
    ]);
    const table = useTable({
      columns: [{ prop: 'id', label: 'ID' }],
      data: [],
      searchFields: [{ path: 'keyword', label: '关键词', component: 'input' }],
    });
    const Inner = defineComponent({
      setup:
        (_, { slots }) =>
        () =>
          h(ProComponentProvider, null, slots),
    });

    const wrapper = mount(ProComponentProvider, {
      props: {
        componentMap: { input: CustomInput },
        componentVars: { input: { placeholder: 'OUTER-PH' } },
        locale: { 'table.query': 'OUTER-QUERY' },
      },
      slots: {
        default: () =>
          h(Inner, null, {
            default: () => [h(ProForm, { form }), h(ProTable, { table })],
          }),
      },
      global: { stubs: { transition: false } },
    });
    await flushPromises();

    const brandInput = wrapper.find('.nested-brand-input');
    expect(brandInput.exists()).toBe(true);
    expect(brandInput.attributes('placeholder')).toBe('OUTER-PH');
    expect(wrapper.find('.pro-table_search-form_search-button').text()).toBe(
      'OUTER-QUERY'
    );

    wrapper.unmount();
  });

  // ----------------------------------------------------
  // PC-A3 [判别]: 嵌套 Provider 同名键覆盖外层，未覆盖键与外层映射继续生效
  // ----------------------------------------------------
  it('PC-A3 [判别]: 嵌套 Provider 覆盖同名键时保留兄弟键与外层 componentMap', async () => {
    const CustomInput = defineComponent({
      props: ['value', 'placeholder'],
      setup(props) {
        return () =>
          h('input', {
            class: 'nested-brand-input',
            value: props.value,
            placeholder: props.placeholder,
          });
      },
    });
    const form = useForm({ title: '' }, [
      { path: 'title', component: 'input' },
    ]);
    const table = useTable({
      columns: [{ prop: 'id', label: 'ID' }],
      data: [],
      searchFields: [{ path: 'keyword', label: '关键词', component: 'input' }],
    });
    const Inner = defineComponent({
      setup:
        (_, { slots }) =>
        () =>
          h(
            ProComponentProvider,
            {
              componentVars: { input: { placeholder: 'INNER-PH' } },
              locale: { 'table.query': 'INNER-QUERY' },
            },
            slots
          ),
    });

    const wrapper = mount(ProComponentProvider, {
      props: {
        componentMap: { input: CustomInput },
        componentVars: { input: { placeholder: 'OUTER-PH' } },
        locale: {
          'table.query': 'OUTER-QUERY',
          'table.reset': 'OUTER-RESET',
        },
      },
      slots: {
        default: () =>
          h(Inner, null, {
            default: () => [h(ProForm, { form }), h(ProTable, { table })],
          }),
      },
      global: { stubs: { transition: false } },
    });
    await flushPromises();

    const brandInput = wrapper.find('.nested-brand-input');
    expect(brandInput.exists()).toBe(true);
    expect(brandInput.attributes('placeholder')).toBe('INNER-PH');
    expect(wrapper.find('.pro-table_search-form_search-button').text()).toBe(
      'INNER-QUERY'
    );
    expect(wrapper.find('.pro-table_search-form_reset-button').text()).toBe(
      'OUTER-RESET'
    );

    wrapper.unmount();
  });

  // ----------------------------------------------------
  // CC-A3 [判别]: 只读 ref 的 hidden 列经列控切换后写入生效
  // ----------------------------------------------------
  it('CC-A3 [判别]: hidden 为只读 ref 的列经列控取消勾选后真实隐藏', async () => {
    const hiddenComputed = computed(() => false);
    const table = useTable({
      columns: [
        { key: 'name', prop: 'name', label: '姓名', hidden: hiddenComputed },
        { key: 'age', prop: 'age', label: '年龄' },
      ] as any,
      data: [],
    });
    const wrapper = mount(ColumnControl, {
      props: { columns: table.columns.value, table },
      global: { stubs: { transition: false } },
    });
    await flushPromises();

    const vm = wrapper.vm as any;
    expect(
      vm.checkedColumnsOptions.find((opt: any) => opt.value === 'name')
    ).toMatchObject({ checked: true });

    // 取消勾选：ref 被普通值替换后写入
    vm.checkedColumnKeys = ['age'];
    await flushPromises();
    const nameColumn = table.columns.value.find(
      (item: any) => item.key === 'name'
    ) as any;
    expect(nameColumn.hidden).toBe(true);
    expect(isRef(toRaw(nameColumn).hidden)).toBe(false);

    // 再次勾选恢复展示
    vm.checkedColumnKeys = ['name', 'age'];
    await flushPromises();
    expect(
      (table.columns.value.find((item: any) => item.key === 'name') as any)
        .hidden
    ).toBe(false);

    wrapper.unmount();
  });

  // ----------------------------------------------------
  // PC-A4 [判别]: 嵌套 Provider 同一组件键的兄弟属性逐属性继承
  // ----------------------------------------------------
  it('PC-A4 [判别]: 嵌套 Provider 同一组件键的兄弟属性逐属性继承，同名属性内层覆盖', async () => {
    const mountNested = async (innerVars: Record<string, any>) => {
      const form = useForm({}, [{ path: 'a', component: 'input' }]);
      const wrapper = mount(ProComponentProvider, {
        props: {
          componentVars: { input: { placeholder: 'OUTER-PH' } } as any,
        },
        slots: {
          default: () =>
            h(
              ProComponentProvider,
              { componentVars: innerVars as any },
              { default: () => h(ProForm, { form }) }
            ),
        },
        global: { stubs: { transition: false } },
      });
      await flushPromises();
      const merged = (
        form.fields.value[0] as any
      ).getComponentComputedProps?.();
      wrapper.unmount();
      return merged;
    };

    // 内层只覆盖 clearable：外层的 placeholder 继续生效
    expect(await mountNested({ input: { clearable: false } })).toMatchObject({
      placeholder: 'OUTER-PH',
      clearable: false,
    });

    // 内层同名属性覆盖外层
    expect(
      await mountNested({ input: { placeholder: 'INNER-PH' } })
    ).toMatchObject({ placeholder: 'INNER-PH' });
  });
});
