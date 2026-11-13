import { defineComponent, h, markRaw, ref } from 'vue';
import { loadProPackage, mountLab, readLib, readParams, runLab } from './lab';

const lib = readLib('antd');
const params = readParams();
const isElement = lib === 'element';
const mode = params.get('mode') ?? '';
const slotMode = mode === 'slot-columns';
const paginationEnabled = params.get('pagination') !== 'false';
const controlMode = params.get('control');

const ALL_ROWS = Array.from({ length: 25 }, (_, index) => ({
  id: index + 1,
  name: `名称 ${index + 1}`,
  status: index % 2 === 0 ? 'on' : 'off',
  description:
    `第 ${index + 1} 行的描述文本：` +
    '这是一段用于验证省略提示的长文本。'.repeat(6),
}));
const ROWS = mode === 'empty' ? [] : ALL_ROWS;

const FILTERS = [
  { text: '启用', value: 'on' },
  { text: '停用', value: 'off' },
];

const baseColumns = isElement
  ? [
      { prop: 'id', label: 'ID', width: 80 },
      { prop: 'name', label: '名称', width: 160 },
      {
        prop: 'description',
        label: '描述',
        width: 220,
        showOverflowTooltip: true,
      },
      { prop: 'status', label: '状态', width: 120 },
    ]
  : [
      { title: 'ID', dataIndex: 'id', width: 80, sorter: true },
      { title: '名称', dataIndex: 'name', width: 160 },
      {
        title: '描述',
        dataIndex: 'description',
        width: 220,
        ellipsis: true,
      },
      {
        title: '状态',
        dataIndex: 'status',
        width: 120,
        filters: FILTERS,
        filterMultiple: false,
      },
    ];

const groupedColumns = isElement
  ? [
      {
        label: '用户',
        children: [
          { prop: 'id', label: 'ID', width: 80 },
          { prop: 'name', label: '名称', width: 160 },
        ],
      },
      {
        prop: 'description',
        label: '描述',
        width: 220,
        showOverflowTooltip: true,
      },
      { prop: 'status', label: '状态', width: 120 },
    ]
  : [
      {
        title: '用户',
        children: [
          { title: 'ID', dataIndex: 'id', width: 80, sorter: true },
          { title: '名称', dataIndex: 'name', width: 160 },
        ],
      },
      {
        title: '描述',
        dataIndex: 'description',
        width: 220,
        ellipsis: true,
      },
      {
        title: '状态',
        dataIndex: 'status',
        width: 120,
        filters: FILTERS,
        filterMultiple: false,
      },
    ];

const columns =
  mode === 'grouped'
    ? groupedColumns
    : baseColumns.map((column, index) =>
        mode === 'hidden-column' && index === 1
          ? { ...column, hidden: true }
          : column
      );

const searchFields = [
  {
    path: 'keyword',
    label: '关键词',
    component: 'input',
    ...(isElement ? { clearable: false } : { allowClear: false }),
    componentDataAttrs: { 'data-testid': 'control-keyword' },
  },
];

/** 列控配置模式：验证 labels / excludedKeys / disabledKeys / disableCheckAll */
const control =
  controlMode === 'config'
    ? {
        sizeControl: true,
        columnControl: {
          labels: { name: '名称列' },
          excludedKeys: ['description'],
          disabledKeys: ['id'],
          disableCheckAll: true,
        },
      }
    : true;

const TableContainer = markRaw(
  defineComponent({
    name: 'TableContainer',
    setup(_, { slots }) {
      return () =>
        h('div', { 'data-testid': 'table-container' }, slots.default?.());
    },
  })
);

const CustomSearchButton = markRaw(
  defineComponent({
    name: 'CustomSearchButton',
    setup(_, { attrs }) {
      return () =>
        h(
          'button',
          {
            'data-testid': 'custom-search-button',
            type: 'button',
            onClick: (event: MouseEvent) => (attrs as any).onClick?.(event),
          },
          'SEARCH'
        );
    },
  })
);

const CustomResetButton = markRaw(
  defineComponent({
    name: 'CustomResetButton',
    setup(_, { attrs }) {
      return () =>
        h(
          'button',
          {
            'data-testid': 'custom-reset-button',
            type: 'button',
            onClick: (event: MouseEvent) => (attrs as any).onClick?.(event),
          },
          'RESET'
        );
    },
  })
);

runLab(async () => {
  const pkg = await loadProPackage(lib);
  const { ProTable, useTable } = pkg;

  const tableParams: Record<string, any> = {
    pageParam: { current: 1, pageSize: 10, total: ROWS.length },
    searchFields,
  };
  if (!slotMode) tableParams.columns = columns;
  const initialRows = slotMode ? ROWS.slice(0, 3) : ROWS.slice(0, 10);
  if (isElement) tableParams.data = initialRows;
  else tableParams.dataSource = initialRows;

  const table = useTable(tableParams);
  const calls: Array<{ page: number; pageSize: number; keyword: string }> = [];
  let lastChange: any = null;
  const pending: Array<{
    keyword: string;
    page: number;
    pageSize: number;
    resolve: () => void;
  }> = [];

  const applyRows = (keyword: string, page: number, pageSize: number) => {
    if (slotMode) {
      const slotRows = ROWS.slice(0, 3);
      table.pageParam.total = slotRows.length;
      if (isElement) table.data.value = slotRows;
      else table.dataSource.value = slotRows;
      return slotRows;
    }
    const filtered = keyword
      ? ROWS.filter(row => row.name.includes(keyword))
      : ROWS;
    table.pageParam.total = filtered.length;
    const pageRows = paginationEnabled
      ? filtered.slice((page - 1) * pageSize, page * pageSize)
      : filtered;
    if (isElement) table.data.value = pageRows;
    else table.dataSource.value = pageRows;
    return pageRows;
  };

  const load = () => {
    const keyword = String(table.searchForm?.getFormData?.('keyword') ?? '');
    const page = table.pageParam.current;
    const pageSize = table.pageParam.pageSize;
    calls.push({ page, pageSize, keyword });

    if (mode === 'loading' || mode === 'race') {
      return new Promise<void>(resolve => {
        pending.push({ keyword, page, pageSize, resolve });
      }).then(() => applyRows(keyword, page, pageSize));
    }
    return Promise.resolve(applyRows(keyword, page, pageSize));
  };

  const onChange = (
    _pagination: unknown,
    filters: unknown,
    sorter: unknown
  ) => {
    lastChange = { filters, sorter };
  };

  const tableProps: Record<string, any> = {
    table,
    search: load,
    control,
    onChange,
  };
  if (!['no-immediate', 'loading', 'race'].includes(mode)) {
    tableProps.immediateSearch = true;
  }
  if (!paginationEnabled) tableProps.pagination = false;
  if (!isElement) tableProps.ellipsisTooltip = true;
  if (mode === 'container') tableProps.tableContainer = TableContainer;
  if (mode === 'inline') tableProps.searchFormConfig = { layout: 'inline' };
  if (mode === 'hidden-search') {
    tableProps.searchFormConfig = { hidden: true };
  }
  if (mode === 'custom-buttons') {
    tableProps.searchFormConfig = {
      searchButton: CustomSearchButton,
      resetButton: CustomResetButton,
    };
  }
  if (mode === 'no-buttons') {
    tableProps.searchFormConfig = {
      searchButton: false,
      resetButton: false,
    };
  }
  if (mode === 'no-index') tableProps.addIndexColumn = false;

  const slots: Record<string, any> = {};
  if (mode === 'slots') {
    slots['button-bar'] = () =>
      h('div', { 'data-testid': 'slot-button-bar' }, 'BAR');
    slots.toolbar = () => h('div', { 'data-testid': 'slot-toolbar' }, 'TOOL');
    slots.table = () => h('div', { 'data-testid': 'slot-table' }, 'TABLE');
  }
  if (mode === 'search-slot') {
    slots['search-form'] = () =>
      h('div', { 'data-testid': 'slot-search-form' }, 'SEARCH');
  }

  const showSlot = ref(true);
  let SlotColumn: any;
  if (slotMode) {
    const host =
      lib === 'antd'
        ? await import('ant-design-vue')
        : await import('antdv-next');
    SlotColumn = (host as any).TableColumn;
  }
  const slotColumns = () => [
    h(SlotColumn, { dataIndex: 'id', title: 'SlotID' }),
    h(SlotColumn, { dataIndex: 'name', title: 'SlotName' }),
  ];

  const api = {
    calls: () => calls.slice(),
    getPage: () => table.pageParam.current,
    getPageSize: () => table.pageParam.pageSize,
    getTotal: () => table.pageParam.total,
    getKeyword: () => table.searchForm?.getFormData?.('keyword') ?? '',
    getLastChange: () => lastChange,
    showColumn: (key = 'name') => table.setColumn(key, { hidden: false }),
    pending: () => pending.length,
    resolveNext: () => {
      const item = pending.shift();
      item?.resolve();
    },
    toggleSlot: () => {
      showSlot.value = !showSlot.value;
    },
  };

  const Root = defineComponent({
    name: 'ProTableLab',
    setup() {
      return () => {
        const tableSlots = slotMode
          ? showSlot.value
            ? { default: slotColumns }
            : {}
          : slots;
        const tableNode = h(ProTable as any, tableProps, tableSlots);
        if (!slotMode) return tableNode;
        return h('div', [
          tableNode,
          h(
            'button',
            {
              'data-testid': 'toggle-slot',
              type: 'button',
              onClick: () => api.toggleSlot(),
            },
            '切换插槽列'
          ),
        ]);
      };
    },
  });

  await mountLab(Root, api);
});
