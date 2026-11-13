import { defineComponent, h, reactive, ref } from 'vue';
import { loadProPackage, mountLab, readLib, runLab } from './lab';

const lib = readLib('antd');

/** 两边传入完全一致的显式属性，用于中和 ProForm 的全局默认值 */
const INPUT_PROPS = {
  placeholder: '请输入姓名',
  maxlength: 50,
  allowClear: false,
};
const SELECT_PROPS = {
  placeholder: '请选择分类',
  allowClear: false,
  options: [
    { label: '分类A', value: 'a' },
    { label: '分类B', value: 'b' },
  ],
};

const NAME_RULES = [{ required: true, message: '请输入姓名' }];
const CATEGORY_RULES = [{ required: true, message: '请选择分类' }];

runLab(async () => {
  const pkg = await loadProPackage(lib);
  const { ProForm, useForm } = pkg;
  const host =
    lib === 'antd'
      ? await import('ant-design-vue')
      : await import('antdv-next');
  const { Form, FormItem, Input, Select } = host as any;

  const disabled = ref(false);
  const nativeData = reactive<Record<string, any>>({
    name: '',
    category: undefined,
  });
  const nativeFormRef = ref<any>();

  const NativeForm = defineComponent({
    name: 'NativeForm',
    setup() {
      return () =>
        h(
          Form,
          {
            model: nativeData,
            disabled: disabled.value,
            ref: nativeFormRef,
          },
          {
            default: () => [
              h(
                FormItem,
                {
                  name: 'name',
                  label: '姓名',
                  rules: NAME_RULES,
                  path: 'name',
                },
                {
                  default: () =>
                    h(Input as any, {
                      ...INPUT_PROPS,
                      disabled: disabled.value,
                      value: nativeData.name,
                      'onUpdate:value': (value: string) =>
                        (nativeData.name = value),
                    }),
                }
              ),
              h(
                FormItem,
                {
                  name: 'category',
                  label: '分类',
                  rules: CATEGORY_RULES,
                  path: 'category',
                },
                {
                  default: () =>
                    h(Select as any, {
                      ...SELECT_PROPS,
                      disabled: disabled.value,
                      value: nativeData.category,
                      'onUpdate:value': (value: unknown) =>
                        (nativeData.category = value),
                    }),
                }
              ),
            ],
          }
        );
    },
  });

  const form = useForm({ name: '', category: undefined }, [
    {
      path: 'name',
      label: '姓名',
      component: 'input',
      rules: NAME_RULES,
      ...INPUT_PROPS,
    },
    {
      path: 'category',
      label: '分类',
      component: 'select',
      rules: CATEGORY_RULES,
      ...SELECT_PROPS,
    },
  ] as any);

  const itemHtml = (root: string, index: number) => {
    const el = document.querySelectorAll(
      `[data-testid="${root}"] .ant-form-item`
    )[index];
    return el ? el.outerHTML : null;
  };
  const normalizeAttr = (name: string, value: string) => {
    if (name !== 'class') return value;
    return value
      .replace(/css-dev-only-do-not-override-[a-z0-9]+/g, 'css-hash')
      .replace(/\bant-form-show-help-[a-z-]+\b/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  };
  /* 属性顺序与注释节点不参与语义比较，按标签/排序属性/文本/子节点归一 */
  const canonical = (root: string, index: number) => {
    const el = document.querySelectorAll(
      `[data-testid="${root}"] .ant-form-item`
    )[index];
    if (!el) return null;
    const walk = (node: Element): any => ({
      tag: node.tagName.toLowerCase(),
      attrs: Array.from(node.attributes)
        .filter(attr => attr.name !== 'path')
        .map(attr => [attr.name, normalizeAttr(attr.name, attr.value)])
        .sort((a, b) => a[0].localeCompare(b[0])),
      text:
        node.children.length === 0
          ? (node.textContent ?? '').trim()
          : undefined,
      children: Array.from(node.children).map(walk),
    });
    return walk(el);
  };
  const inputBox = (root: string) => {
    const el = document.querySelector(
      `[data-testid="${root}"] .ant-form-item input`
    );
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    return { width: rect.width, height: rect.height };
  };

  const api = {
    nativeHtml: (index = 0) => itemHtml('native-root', index),
    proHtml: (index = 0) => itemHtml('pro-root', index),
    nativeSnapshot: (index = 0) => canonical('native-root', index),
    proSnapshot: (index = 0) => canonical('pro-root', index),
    nativeInputBox: () => inputBox('native-root'),
    proInputBox: () => inputBox('pro-root'),
    setDisabled: (value: boolean) => {
      disabled.value = value;
    },
    validate: async () => {
      await Promise.allSettled([
        nativeFormRef.value?.validate?.(),
        form.formRef.value?.validate?.(),
      ]);
    },
  };

  const Root = defineComponent({
    name: 'ProFormParityLab',
    setup() {
      return () =>
        h('div', { style: { display: 'flex', gap: '24px', width: '100%' } }, [
          h('div', { 'data-testid': 'native-root', style: { flex: '1' } }, [
            h('p', { class: 'lab-pane-title' }, '原生组合'),
            h(NativeForm),
          ]),
          h('div', { 'data-testid': 'pro-root', style: { flex: '1' } }, [
            h('p', { class: 'lab-pane-title' }, 'ProForm'),
            h(ProForm as any, { form, disabled: disabled.value }),
          ]),
        ]);
    },
  });

  await mountLab(Root, api);
});
