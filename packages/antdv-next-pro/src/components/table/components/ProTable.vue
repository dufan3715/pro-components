<script lang="ts" setup generic="T extends Table<any> = Table">
/**
 * 配置驱动的表格组件
 *
 * @component ProTable
 *
 * ## 架构概览
 *
 * ProTable 是表格系统的顶层容器，负责：
 * 1. 接收 useTable() 创建的表格实例，驱动列、数据源、分页的渲染
 * 2. 内部集成 SearchForm 搜索区域（基于 ProForm）
 * 3. 支持列动态控制（显示/隐藏）和尺寸控制
 * 4. 将分页变化和搜索事件串联到数据查询流程
 *
 * ## 数据流
 *
 * ```
 * useTable({ columns, dataSource, searchFields, ... })
 *   ↓ 传入 :table prop
 * ProTable
 *   ├── SearchForm (使用 table.searchForm 管理搜索条件)
 *   │     └── ProForm
 *   ├── SizeControl (表格尺寸切换)
 *   ├── ColumnControl (列显示/隐藏)
 *   └── ATable (antdv-next Table)
 *         └── 转发所有 table 插槽
 * ```
 *
 * ## 搜索行为
 *
 * 1. 搜索：分页回到第一页后发起查询
 * 2. 分页变化：分页参数同步后发起查询
 * 3. 重置：查询参数恢复初始值后重新查询
 *
 * ## 列来源
 *
 * 显式 `:columns` 优先于 `:table` 实例的 `columns`；显式列按原样透传给宿主，不补齐 `key`，
 * 需由调用方提供 `key` / `dataIndex` / `prop`。显式模式下 `setColumn` 与列控入口均不生效。
 *
 * @template T - 表格实例类型（useTable 返回值）
 *
 * @param {T} [table] - 列表表格对象，来自 useTable
 * @param {() => Promise<unknown>} [search] - 列表数据查询方法；异常需在方法内部捕获，组件不吞异常
 * @param {boolean} [addIndexColumn] - 是否在首列插入序号列
 * @param {boolean} [immediateSearch] - 挂载后是否立即触发一次查询
 * @param {boolean | Partial<Control>} [control] - 是否展示尺寸与列控制按钮；显式传入 columns 时列控入口不渲染
 * @param {SearchFormConfig} [searchFormConfig] - 搜索栏查询字段表单配置
 * @param {ContainerComponent | false} [tableContainer] - 表格区域包裹容器
 * @param {boolean | EllipsisTooltipConfig} [ellipsisTooltip] - truthy 时全局启用所有列；对象同时作为 Tooltip 配置；列上 `showTooltip: false` 或 `ellipsis: false` 可退出
 *
 * @slot search-form - 搜索区域插槽，作用域参数 form / search / reset
 * @slot button-bar - 表格头部按钮区插槽
 * @slot toolbar - 工具栏插槽
 * @slot default - 透传给宿主表格的默认插槽；未显式绑定 `columns` 且表格实例无列时用于声明列，显式传入（含空数组）时以列配置为准
 * @slot table - 表格区域插槽，作用域参数 columns / dataSource / pagination / loading / size / onChange
 */

import type {
  PaginationProps,
  TableProps,
  ColumnType,
} from '../../../shared/ui';
import { Table as ATable, TableColumn, tableProps } from '../../../shared/ui';
import {
  computed,
  nextTick,
  onMounted,
  onUpdated,
  inject,
  ref,
  shallowRef,
  toValue,
  triggerRef,
  watch,
  type Slot,
} from 'vue';
import { INJECT_CONFIG } from '../../component-provider/constants';
import ContainerFragment from '../../form/components/ContainerFragment/index.vue';
import type { ContainerComponent } from '../../form/types';
import SearchForm from './SearchForm.vue';
import type { SearchFormProps } from './SearchForm.vue';
import type { Table } from '../hooks/useTable';
import { useLocale } from '../../../locale';
import type { Path } from '../../../shared/core';
import {
  camelizeProperties,
  callListeners,
  getObject,
  isObjectItem,
  isPlainObject,
  isPromise,
  omitBy,
  pick,
  useReactiveAttrs,
} from '../../../shared/core';
import DefaultSearchFormContainer from './DefaultSearchFormContainer.vue';
import DefaultTableContainer from './DefaultTableContainer.vue';
import SizeControl from './SizeControl.vue';
import ColumnControl from './ColumnControl.vue';
import TableEllipsisTooltip from './TableEllipsisTooltip.vue';
import { useEllipsisTooltip } from '../hooks/useEllipsisTooltip';
import { useEllipsisTooltipColumns } from '../hooks/useEllipsisTooltipColumns';
import type { ComponentSlots } from 'vue-component-type-helpers';
import type {
  Column,
  Columns,
  ColumnControlConfig,
  EllipsisTooltipConfig,
} from '../types';

defineOptions({ name: 'ProTable', inheritAttrs: false });

const tableProperties = Object.keys(tableProps());

/*
 * 组件自身消费、不向宿主表格透传的 attrs 键：class / style 由根容器消费，
 * onSearch 由内部搜索流程消费
 */
const consumedAttrKeys = ['class', 'style', 'onSearch'];

/*
 * 透传取值：宿主静态 props 可用时按宿主导出的键名筛选；不可用时除组件自身消费的键外
 * 全部透传，宿主表格忽略无法识别的属性
 */
const pickTableProps = (source: Record<string, any>): Record<string, any> => {
  if (tableProperties.length > 0) return pick(source, tableProperties);
  const consumedKeys = new Set([...Object.keys(props), ...consumedAttrKeys]);
  return Object.fromEntries(
    Object.entries(source).filter(([key]) => !consumedKeys.has(key))
  );
};

type Control = {
  sizeControl: boolean;
  columnControl: boolean | ColumnControlConfig<Path<RecordType>>;
};

type SearchFormConfig = Omit<SearchFormProps, 'form'> & {
  // 是否隐藏搜索表单
  hidden?: boolean;
  // 搜索区域包裹容器
  container?: ContainerComponent | false;
};

type Props = {
  /** 列表表格对象，来自 `useTable` */
  table?: T;
  /** 列表数据查询方法；异常需在方法内部捕获，组件不吞异常 */
  search?: () => Promise<unknown>;
  /** 是否在首列插入序号列 */
  addIndexColumn?: boolean;
  /** 是否展示尺寸与列控制按钮；显式传入 columns 时列控入口不渲染 */
  control?: boolean | Partial<Control>;
  /** 挂载后是否立即触发一次查询 */
  immediateSearch?: boolean;
  /** 搜索栏查询字段表单配置 */
  searchFormConfig?: SearchFormConfig;
  /** 表格区域包裹容器 */
  tableContainer?: ContainerComponent | false;
  /** 表格级省略 Tooltip 配置；truthy 时全局启用 */
  ellipsisTooltip?: boolean | EllipsisTooltipConfig;
  /** 显式列配置，优先于 table.columns */
  columns?: TableProps['columns'];
  /** 显式数据源，优先于 table.dataSource */
  dataSource?: TableProps['dataSource'];
  /** 显式分页配置，优先于 Provider 与 table.pageParam */
  pagination?: TableProps['pagination'];
} & /* @vue-ignore */ Omit<TableProps, 'columns' | 'dataSource' | 'pagination'>;

const props = withDefaults(defineProps<Props>(), {
  table: undefined,
  search: undefined,
  addIndexColumn: undefined,
  control: undefined,
  immediateSearch: undefined,
  searchFormConfig: undefined,
  tableContainer: undefined,
  ellipsisTooltip: undefined,
  columns: undefined,
  dataSource: undefined,
  pagination: undefined,
});

const { t } = useLocale();

const config = INJECT_CONFIG['pro-table'];
const injectPropsRaw = inject(config.injectionKey, config.default);
const injectProps = computed(() => toValue(injectPropsRaw) || {});

/* Provider 注入的不可注入键（columns / dataSource / loading）已在注入层剔除，此处直接取用其注入属性 */
const injectAttrs = computed<TableProps>(
  () => pickTableProps(injectProps.value) as TableProps
);

const computedSearchFormConfig = computed(() => {
  const container =
    props.searchFormConfig?.container ??
    injectProps.value.searchFormConfig?.container ??
    DefaultSearchFormContainer;
  return {
    ...injectProps.value.searchFormConfig,
    ...getObject(props.searchFormConfig),
    container: container ? container : undefined,
  };
});

/** SearchForm 属性面：容器与显隐由 ProTable 自身消费，不下发 SearchForm */
const searchFormProps = computed(() => {
  const {
    container: _container,
    hidden: _hidden,
    ...rest
  } = computedSearchFormConfig.value;
  return rest;
});

const attrs: Record<string, any> = useReactiveAttrs();
/** attrs 的驼峰视图：模板中以 kebab-case 写法的绑定键在此归一 */
const tableAttrs = computed<TableProps>(() => {
  return omitBy(
    pickTableProps(camelizeProperties(attrs)),
    value => value === undefined
  ) as TableProps;
});

const computedTableContainer = computed(() => {
  const container =
    props.tableContainer ??
    injectProps.value.tableContainer ??
    DefaultTableContainer;
  return container ? container : undefined;
});

type ReturnGenericParameterTypes<V> = V extends Table<any, infer R> ? R : never;
type RecordType = ReturnGenericParameterTypes<T>;

/*
 * 序号列随有效分页偏移：分页关闭时退化为 index + 1；
 * current / pageSize 取有效分页（显式 :pagination 或 Provider 注入），table.pageParam 仅作兜底
 */
const getIndex = (i: number) => {
  const pagination = computedPagination.value;
  if (pagination === false) return i + 1;
  const pageParam = props.table?.pageParam;
  const current = pagination.current ?? pageParam?.current ?? 1;
  const pageSize = pagination.pageSize ?? pageParam?.pageSize ?? 10;
  return (current - 1) * pageSize + i + 1;
};

const indexColumn = computed<ColumnType>(() => ({
  title: t('table.index'),
  dataIndex: '__INDEX__',
  key: '__INDEX__',
  width: 80,
  // antdv-next 的 render 为位置参数签名：(value, record, index)
  render: (_value: any, _record: any, index: number) => getIndex(index),
}));

/** 调用方是否显式传入 columns（值为 undefined 时视为未指定） */
const hasExplicitColumns = computed(() => props.columns !== undefined);

/** 插槽序号列的单元格渲染：按有效分页偏移行号（第三参为同级组内下标） */
const slotIndexRender = (_value: any, _record: any, index: number) =>
  getIndex(index);

// 列来源优先级：显式绑定 > table 实例（useTable 创建的 columns）；显式列原样透传，不补齐 key
const columnSource = computed<any[]>(() => {
  return (props.columns ?? toValue(props.table?.columns) ?? []) as any[];
});

/* 无列源且存在默认插槽时由宿主消费插槽列，序号列改由插槽内的列组件提供 */
const slotColumnsMode = computed(
  () =>
    !hasExplicitColumns.value &&
    Boolean(slotsRef.value.default) &&
    columnSource.value.length === 0
);
const indexEnabled = computed(() =>
  Boolean(props.addIndexColumn ?? injectProps.value.addIndexColumn)
);

const computedColumns = computed<Columns<RecordType>>(() => {
  if (slotColumnsMode.value) return [];
  return indexEnabled.value
    ? [indexColumn.value, ...columnSource.value]
    : columnSource.value;
});

const ellipsisTooltipValue = computed(
  () => props.ellipsisTooltip ?? injectProps.value.ellipsisTooltip
);
const ellipsisTooltipConfig = computed<EllipsisTooltipConfig>(() =>
  typeof ellipsisTooltipValue.value === 'object' && ellipsisTooltipValue.value
    ? ellipsisTooltipValue.value
    : {}
);
const ellipsisTooltipGlobal = computed(() =>
  Boolean(ellipsisTooltipValue.value)
);

const {
  columns: visibleComputedColumns,
  hasTooltip: ellipsisTooltipEnabled,
  resolveSorterColumn,
} = useEllipsisTooltipColumns(
  () => computedColumns.value,
  () => ellipsisTooltipGlobal.value
);

/* 宿主列绑定：插槽列模式下不下发列配置，其余模式始终以列配置为准 */
const hostColumns = computed(() =>
  slotColumnsMode.value ? undefined : visibleComputedColumns.value
);
const rootRef = ref<HTMLElement | null>(null);

const size = defineModel<TableProps['size']>('size');
const loading = defineModel<boolean>('loading', { default: false });

// 递增序号做请求竞态守卫，仅最新一次请求可变更 loading
let searchSequence = 0;
// 告警文案按原因分键，各原因独立去重
const SEARCH_WARN_MESSAGES = {
  duplicate:
    '同时配置了 :search prop 与 @search 监听，@search 监听不会被执行，请仅保留其一。',
  'not-promise':
    'search 未返回 Promise，本次查询不参与 loading 竞态管理（在途请求的 loading 状态保持不变）。',
} as const;
const warnedSearchReasons = new Set<keyof typeof SEARCH_WARN_MESSAGES>();
const warnSearchConfig = (reason: keyof typeof SEARCH_WARN_MESSAGES) => {
  if (warnedSearchReasons.has(reason)) return;
  warnedSearchReasons.add(reason);
  console.warn(`[ProTable] ${SEARCH_WARN_MESSAGES[reason]}`);
};
const _search = async () => {
  const search = props.search || attrs.onSearch;
  if (props.search && attrs.onSearch) {
    warnSearchConfig('duplicate');
  }
  const results = callListeners(search);
  if (!results.length) return;
  const promises = results.filter(isPromise);
  if (!promises.length) {
    warnSearchConfig('not-promise');
    return;
  }
  const seq = ++searchSequence;
  loading.value = true;
  try {
    const settled = await Promise.allSettled(promises);
    const rejected = settled.find(item => item.status === 'rejected') as
      | PromiseRejectedResult
      | undefined;
    if (rejected) throw rejected.reason;
  } finally {
    if (seq === searchSequence) {
      loading.value = false;
    }
  }
};

// 重置：恢复查询参数到初始值，重新搜索
const reset = () => {
  props.table?.resetQueryParams?.();
  nextTick(() => {
    _search();
  });
};

const customSlotNames = [
  'search-form',
  'button-bar',
  'toolbar',
  'table',
] as const;

type CustomSlots = Readonly<
  Partial<Record<(typeof customSlotNames)[number], Slot>>
>;
type TableSlots = Omit<ComponentSlots<typeof ATable>, 'bodyCell'> &
  Readonly<{
    bodyCell?: (props: {
      text: any;
      record: RecordType;
      index: number;
      column: Column<RecordType>;
    }) => void;
  }>;
type Slots = Omit<TableSlots & CustomSlots, 'default'> & {
  /** 透传宿主表格的默认插槽，用于以宿主列组件声明列 */
  default?: Slot;
};

const slots = defineSlots<Slots>();
/* 默认插槽存在性随父级重渲染更新：运行期增删插槽后插槽列模式可感知 */
const slotsRef = shallowRef<Record<string, any>>(slots);
onUpdated(() => {
  triggerRef(slotsRef);
});
const forwardedSlotNames = () =>
  (Object.keys(slots) as Array<Extract<keyof Slots, string>>).filter(
    name => !customSlotNames.includes(name as any)
  );

const columnRequiredSlotNames = new Set([
  'bodyCell',
  'headerCell',
  'filterDropdown',
  'filterIcon',
]);

/**
 * 判定插槽在当前渲染状态下是否可渲染
 *
 * @description 列依赖插槽（`bodyCell` / `headerCell` / `filterDropdown` / `filterIcon`）仅在存在可见列
 * 且作用域中带有 `column` 时渲染：列被动态隐藏或全部隐藏时，旧单元格销毁过渡帧或空占位中
 * `column` 可能为 undefined，该帧内不渲染。非列依赖的表格级插槽（`emptyText` / `footer` / `summary` 等）始终渲染。
 *
 * @param name - 插槽名
 * @param scoped - 插槽作用域参数
 * @returns 该插槽当前是否参与渲染
 */
const isSlotRenderable = (name: string, scoped: any) => {
  if (columnRequiredSlotNames.has(name)) {
    return visibleComputedColumns.value.length > 0 && Boolean(scoped?.column);
  }
  return true;
};

const searchPage1st = () => {
  props.table?.setPageParam?.({ current: 1 });
  _search();
};

/*
 * 表格尺寸单一来源：本地模型（显式绑定或 SizeControl 回写）> Provider 注入；
 * 本地模型为 undefined 时视为未指定，Provider 注入值继续生效
 */
const effectiveSize = computed<TableProps['size']>(() => {
  return size.value ?? injectAttrs.value.size;
});

/*
 * 下发给宿主表格的属性：Provider 注入为底（其不可注入键已在注入层剔除），调用方绑定覆盖同键；
 * pagination / onChange 由模板显式绑定收口
 */
const computedTableProps = computed<TableProps>(() => {
  const merged = {
    ...injectAttrs.value,
    ...tableAttrs.value,
  } as Record<string, any>;
  delete merged.pagination;
  delete merged.onChange;
  merged.size = effectiveSize.value;
  return merged as TableProps;
});

const ellipsisTooltipContainer = computed(() => {
  const getPopupContainer = ellipsisTooltipConfig.value.getPopupContainer;
  if (!getPopupContainer) return undefined;
  return () => {
    if (typeof document === 'undefined') return undefined;
    const root = rootRef.value ?? document.body;
    return getPopupContainer(root) ?? document.body;
  };
});
const ellipsisTooltipDelay = computed(() =>
  Math.max(0, (ellipsisTooltipConfig.value.mouseEnterDelay ?? 0.2) * 1000)
);
const ellipsisTooltipLeaveDelay = computed(() =>
  Math.max(0, (ellipsisTooltipConfig.value.mouseLeaveDelay ?? 0.1) * 1000)
);
const ellipsisTooltipProps = computed(() => {
  const config = ellipsisTooltipConfig.value;
  const {
    getPopupContainer: _getPopupContainer,
    mouseEnterDelay: _mouseEnterDelay,
    mouseLeaveDelay: _mouseLeaveDelay,
    ...rest
  } = config;
  return rest;
});

const ellipsisTooltipOverlay = shallowRef<HTMLElement | null>(null);
const setEllipsisTooltipOverlay = (element: HTMLElement | null) => {
  ellipsisTooltipOverlay.value = element;
};

const {
  open: ellipsisTooltipOpen,
  content: ellipsisTooltipContent,
  anchorStyle: ellipsisTooltipAnchorStyle,
  onMouseOver: onEllipsisMouseOver,
  onMouseOut: onEllipsisMouseOut,
  close: closeEllipsisTooltip,
} = useEllipsisTooltip(
  rootRef,
  ellipsisTooltipEnabled,
  ellipsisTooltipDelay,
  ellipsisTooltipLeaveDelay,
  ellipsisTooltipOverlay
);

const computedDataSource = computed<RecordType[]>(() => {
  return (
    (props.dataSource as RecordType[]) ??
    (toValue(props.table?.dataSource) as RecordType[]) ??
    []
  );
});

// 列或数据变化后旧锚点失效，关闭共享 Tooltip
watch([visibleComputedColumns, computedDataSource], closeEllipsisTooltip);

// 分页优先级：tableAttrs 显式配置 > provider 全局配置 > 默认合成
const computedPagination = computed<PaginationProps | false>(() => {
  if (props.pagination === false) return false;
  if (isPlainObject(props.pagination)) {
    const globalPagination =
      injectAttrs.value.pagination === false
        ? {}
        : injectAttrs.value.pagination;
    return {
      ...globalPagination,
      ...props.table?.pageParam,
      ...(props.pagination as Record<string, any>),
      showTotal:
        (props.pagination as Record<string, any>)?.showTotal ??
        globalPagination?.showTotal ??
        ((total: number) => t('pagination.total', { total })),
    };
  }
  if (injectAttrs.value.pagination === false) return false;
  return {
    ...injectAttrs.value.pagination,
    ...props.table?.pageParam,
    showTotal:
      injectAttrs.value.pagination?.showTotal ??
      ((total: number) => t('pagination.total', { total })),
  };
});

// 显式 pagination 的 value 键覆盖 pageParam 时，宿主回写不会反映到分页
let warnedPaginationShadow = false;
const warnPaginationShadow = (keys: Array<'current' | 'pageSize'>) => {
  if (warnedPaginationShadow) return;
  warnedPaginationShadow = true;
  console.warn(
    `[ProTable] 显式 :pagination 的 ${keys.join(' / ')} 覆盖了 table.pageParam，翻页或修改页大小后分页不会更新；请移除显式值或在回调中同步更新绑定。`
  );
};

const onTableChange: TableProps['onChange'] = (...args) => {
  props.table?.setPageParam?.(args[0]);
  const nextPagination = computedPagination.value;
  if (props.table?.pageParam && nextPagination !== false) {
    const shadowed = (['current', 'pageSize'] as const).filter(
      key =>
        args[0]?.[key] !== undefined && nextPagination[key] !== args[0][key]
    );
    if (shadowed.length) warnPaginationShadow(shadowed);
  }
  // change 回放：模板监听器优先，未绑定时回退 Provider 全局配置；sorter.column 还原为原始列
  const nextArgs = [...args] as any[];
  const sorterArg = nextArgs[2];
  if (Array.isArray(sorterArg)) {
    nextArgs[2] = sorterArg.map(resolveSorterColumn);
  } else if (sorterArg) {
    nextArgs[2] = resolveSorterColumn(sorterArg);
  }
  try {
    callListeners(attrs.onChange ?? injectProps.value.onChange, ...nextArgs);
  } finally {
    _search();
  }
};

const searchFormVisible = computed(() => {
  const rawFields = props.table?.searchForm?.fields;
  const fieldList =
    (Array.isArray(rawFields) ? rawFields : rawFields?.value) ?? [];
  return !!(
    computedSearchFormConfig.value?.hidden !== true &&
    props.table?.searchForm &&
    fieldList.filter(item => isObjectItem(item) && !toValue(item.hidden))
      .length > 0
  );
});

/*
 * 控制项来源：显式控制配置 > Provider 全局配置
 */
const resolvedControl = computed<{
  sizeControl: boolean;
  columnControl: boolean | ColumnControlConfig<Path<RecordType>>;
}>(() => {
  const controlConfig = props.control ?? injectProps.value.control;
  if (controlConfig === true) {
    return { sizeControl: true, columnControl: true };
  }
  if (controlConfig === false) {
    return { sizeControl: false, columnControl: false };
  }
  return {
    sizeControl: !!controlConfig?.sizeControl,
    columnControl: controlConfig?.columnControl ?? false,
  };
});

/* 显式 columns 模式下渲染源不受 table.setColumn 影响，列控入口隐藏 */
const computedControl = computed(() =>
  hasExplicitColumns.value && resolvedControl.value.columnControl
    ? { ...resolvedControl.value, columnControl: false }
    : resolvedControl.value
);

const columnControlConfig = computed(() => {
  const cc = computedControl.value.columnControl;
  return typeof cc === 'object' ? cc : undefined;
});

onMounted(() => {
  if (props.immediateSearch ?? injectProps.value.immediateSearch) {
    _search();
  }
});

defineExpose({
  /** 手动触发一次查询，与内部搜索共用 loading 竞态守卫 */
  search: _search,
});
</script>

<template>
  <div
    ref="rootRef"
    class="pro-table"
    data-pro-table-root
    :class="attrs.class"
    :style="attrs.style"
    @mouseover="onEllipsisMouseOver"
    @mouseout="onEllipsisMouseOut"
  >
    <ContainerFragment
      v-if="searchFormVisible || $slots['search-form']"
      :component="computedSearchFormConfig.container"
    >
      <slot
        name="search-form"
        v-bind="{ form: props.table?.searchForm, search: searchPage1st, reset }"
      >
        <SearchForm
          v-if="props.table?.searchForm"
          :form="props.table.searchForm"
          v-bind="searchFormProps"
          @search="searchPage1st"
          @reset="reset"
        />
      </slot>
    </ContainerFragment>

    <ContainerFragment :component="computedTableContainer">
      <!-- 工具栏区域：操作按钮（左）+ 视图控制按钮（右） -->
      <div class="pro-table_header">
        <!-- 自定义操作按钮区（如新增、批量删除等） -->
        <div v-if="$slots['button-bar']" class="pro-table_header_button-bar">
          <slot name="button-bar" />
        </div>

        <div v-if="$slots['toolbar']" class="pro-table_header_toolbar">
          <slot name="toolbar" />
        </div>

        <!-- 表格尺寸控制（紧凑 / 默认 / 宽松） -->
        <div
          v-if="computedControl.sizeControl"
          class="pro-table_header_size-control"
        >
          <SizeControl v-model:size="size" :effective-size="effectiveSize" />
        </div>

        <div
          v-if="computedControl.columnControl"
          class="pro-table_header_column-control"
        >
          <ColumnControl
            :columns="computedColumns"
            :table="props.table"
            :column-control="columnControlConfig"
          />
        </div>
      </div>

      <!-- 表格插槽：完全自定义表格渲染 -->
      <slot
        name="table"
        v-bind="{
          columns: visibleComputedColumns,
          dataSource: computedDataSource,
          pagination: computedPagination,
          loading: loading,
          size: effectiveSize,
          onChange: onTableChange,
        }"
      >
        <ATable
          class="pro-table_content"
          v-bind="computedTableProps"
          :loading="loading"
          :columns="hostColumns"
          :data-source="computedDataSource"
          :pagination="computedPagination"
          @change="onTableChange"
        >
          <!-- 透传非默认插槽给 ATable（如 headerCell、bodyCell 等） -->
          <template
            v-for="name of forwardedSlotNames()"
            :key="name"
            #[name]="scoped"
          >
            <TableColumn
              v-if="name === 'default' && slotColumnsMode && indexEnabled"
              key="__INDEX__"
              :title="t('table.index')"
              :width="80"
              data-index="__INDEX__"
              :render="slotIndexRender"
            />
            <slot
              v-if="name === 'default'"
              name="default"
              v-bind="scoped || {}"
            />
            <slot
              v-else-if="isSlotRenderable(name, scoped)"
              :name="name"
              v-bind="scoped"
            />
          </template>
        </ATable>
      </slot>
    </ContainerFragment>

    <TableEllipsisTooltip
      v-if="ellipsisTooltipEnabled"
      :open="ellipsisTooltipOpen"
      :content="ellipsisTooltipContent"
      :anchor-style="ellipsisTooltipAnchorStyle"
      :container="ellipsisTooltipContainer"
      v-bind="ellipsisTooltipProps"
      :set-overlay-element="setEllipsisTooltipOverlay"
    />
  </div>
</template>

<style scoped lang="less">
.pro-table {
  &_header {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    margin-bottom: 16px;

    &:empty {
      display: none;
    }

    &_button-bar {
      flex: 1;
    }

    &_toolbar {
      margin-left: 12px;
    }
  }

  :deep([class*='-pagination']) {
    [class*='-pagination-total-text'] {
      flex: 1;
    }
  }
}
</style>
