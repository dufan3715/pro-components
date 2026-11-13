import { defineComponent, h, markRaw, reactive } from 'vue';
import { loadProPackage, mountLab, readLib, readParams, runLab } from './lab';

const lib = readLib('antd');
const expandStatus = readParams().get('expandStatus') !== 'false';

const heights = reactive<Record<string, number>>({
  f1: 32,
  f2: 32,
  f3: 32,
  f4: 32,
  f5: 32,
});

const makeHeightBox = (path: string) =>
  markRaw(
    defineComponent({
      name: `HeightBox_${path}`,
      inheritAttrs: false,
      setup() {
        return () =>
          h('div', {
            'data-testid': `height-box-${path}`,
            style: {
              height: `${heights[path]}px`,
              background: '#f0f0f0',
              borderRadius: '4px',
            },
          });
      },
    })
  );

const fields = ['f1', 'f2', 'f3', 'f4', 'f5'].map(path => ({
  path,
  label: `字段${path.slice(1)}`,
  component: makeHeightBox(path),
  xs: 24,
  lg: 8,
}));

runLab(async () => {
  const { ProTable, useTable } = await loadProPackage(lib);

  const tableParams =
    lib === 'element'
      ? {
          columns: [{ prop: 'id', label: 'ID' }],
          data: [{ id: 1 }],
          searchFields: fields,
        }
      : {
          columns: [{ title: 'ID', dataIndex: 'id' }],
          dataSource: [{ id: 1 }],
          searchFields: fields,
        };

  const Root = defineComponent({
    name: 'SearchFormLab',
    setup() {
      const table = useTable(tableParams);
      return () =>
        h(ProTable as any, {
          table,
          search: () => Promise.resolve(),
          searchFormConfig: {
            expand: { minExpandRows: 2, expandStatus },
          },
        });
    },
  });

  await mountLab(Root, {
    growField(path: string, height: number) {
      heights[path] = height;
    },
    resetFields() {
      Object.keys(heights).forEach(path => {
        heights[path] = 32;
      });
    },
  });
});
