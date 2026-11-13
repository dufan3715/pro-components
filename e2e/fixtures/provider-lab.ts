import { defineComponent, h, markRaw, ref } from 'vue';
import { loadProPackage, mountLab, readLib, readParams, runLab } from './lab';

const lib = readLib('antd');
const params = readParams();
const mode = params.get('case') ?? 'defaults';

/** componentMap 覆盖内置 input 的自定义控件 */
const CustomMapInput = markRaw(
  defineComponent({
    name: 'CustomMapInput',
    props: { value: { type: String, default: '' } },
    emits: ['update:value'],
    setup(props, { emit }) {
      return () =>
        h('input', {
          'data-testid': 'custom-map-input',
          class: 'lab-input',
          value: props.value ?? '',
          onInput: (event: Event) =>
            emit('update:value', (event.target as HTMLInputElement).value),
        });
    },
  })
);

const clearOff = () =>
  lib === 'element' ? { clearable: false } : { allowClear: false };

runLab(async () => {
  const pkg = await loadProPackage(lib);
  const {
    ProForm,
    ProTable,
    ProComponentProvider,
    useForm,
    useTable,
    enUS,
    zhCN,
    zhTW,
  } = pkg;

  const locale = ref<any>(enUS);
  const form = useForm({ title: '' }, [
    {
      path: 'title',
      label: '标题',
      component: 'input',
      modelProp: 'value',
      ...clearOff(),
      ...(mode === 'override'
        ? {}
        : { componentDataAttrs: { 'data-testid': 'control-title' } }),
    },
  ] as any);

  const table = useTable({
    columns: [{ title: 'ID', dataIndex: 'id' }],
    dataSource: [{ id: 1 }],
    searchFields: [
      {
        path: 'keyword',
        label: '关键词',
        component: 'input',
        ...clearOff(),
        componentDataAttrs: { 'data-testid': 'control-keyword' },
      },
    ],
  } as any);

  const api = {
    getValue: (path: string) => form.getFormData(path),
    setLocale: (name: 'en' | 'tw' | 'cn') => {
      locale.value = name === 'en' ? enUS : name === 'tw' ? zhTW : zhCN;
    },
  };

  const formNode = () => h(ProForm as any, { form });
  const tableNode = () =>
    h(ProTable as any, { table, search: () => Promise.resolve() });

  const content = () =>
    h('div', [
      formNode(),
      mode === 'locale' ? tableNode() : null,
      mode === 'locale'
        ? h('div', { style: { marginTop: '12px' } }, [
            h(
              'button',
              {
                'data-testid': 'locale-en',
                type: 'button',
                onClick: () => api.setLocale('en'),
              },
              'EN'
            ),
            h(
              'button',
              {
                'data-testid': 'locale-tw',
                type: 'button',
                onClick: () => api.setLocale('tw'),
              },
              'TW'
            ),
            h(
              'button',
              {
                'data-testid': 'locale-cn',
                type: 'button',
                onClick: () => api.setLocale('cn'),
              },
              'CN'
            ),
          ])
        : null,
    ]);

  const withProvider = () => {
    if (mode === 'nested') {
      return h(
        ProComponentProvider as any,
        { componentVars: { input: { placeholder: 'outer', maxlength: 20 } } },
        {
          default: () =>
            h(
              ProComponentProvider as any,
              { componentVars: { input: { placeholder: 'inner' } } },
              { default: content }
            ),
        }
      );
    }
    if (mode === 'defaults') {
      return h(
        ProComponentProvider as any,
        { componentVars: { input: { placeholder: 'VAR默认', maxlength: 12 } } },
        { default: content }
      );
    }
    if (mode === 'override') {
      return h(
        ProComponentProvider as any,
        { componentMap: { input: CustomMapInput } },
        { default: content }
      );
    }
    if (mode === 'locale') {
      return h(
        ProComponentProvider as any,
        { locale: locale.value },
        { default: content }
      );
    }
    return content();
  };

  const Root = defineComponent({
    name: 'ProviderLab',
    setup() {
      return () => withProvider();
    },
  });

  await mountLab(Root, api);
});
