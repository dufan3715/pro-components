import { defineConfig } from 'vitepress';

const antdVueProSidebar = [
  {
    text: '指南',
    items: [
      { text: '介绍', link: '/antd-vue-pro/guide/introduction' },
      { text: '快速开始', link: '/antd-vue-pro/guide/getting-started' },
    ],
  },
  {
    text: '组件',
    items: [
      {
        text: 'ProForm',
        items: [
          { text: 'ProForm文档', link: '/antd-vue-pro/components/pro-form/' },
          {
            text: '使用示例',
            items: [
              {
                text: '基础表单',
                link: '/antd-vue-pro/components/pro-form/demos/basic/',
              },
              {
                text: '复杂表单',
                link: '/antd-vue-pro/components/pro-form/demos/complex/',
              },
              {
                text: '使用自定义组件',
                link: '/antd-vue-pro/components/pro-form/demos/custom-component/',
              },
              {
                text: '处理逻辑联动',
                link: '/antd-vue-pro/components/pro-form/demos/linkage/',
              },
              {
                text: '全部组件',
                link: '/antd-vue-pro/components/pro-form/demos/all-components/',
              },
              {
                text: '高级：拓展、覆盖组件',
                link: '/antd-vue-pro/components/pro-form/demos/advanced-component-typing/',
              },
              {
                text: '扩展：容器嵌套',
                link: '/antd-vue-pro/components/pro-form/demos/extension-containers/',
              },
              {
                text: '扩展：嵌套字段',
                link: '/antd-vue-pro/components/pro-form/demos/extension-nested-fields/',
              },
              {
                text: '扩展：属性与样式',
                link: '/antd-vue-pro/components/pro-form/demos/extension-attrs-styles/',
              },
            ],
          },
        ],
      },
      {
        text: 'ProTable',
        items: [
          { text: 'ProTable文档', link: '/antd-vue-pro/components/pro-table/' },
          {
            text: '使用示例',
            items: [
              {
                text: '基础表格',
                link: '/antd-vue-pro/components/pro-table/demos/basic/',
              },
              {
                text: '表格配置项',
                link: '/antd-vue-pro/components/pro-table/demos/configurable/',
              },
              {
                text: '单元格省略 Tooltip',
                link: '/antd-vue-pro/components/pro-table/demos/ellipsis-tooltip/',
              },
              {
                text: '列控制与持久化',
                link: '/antd-vue-pro/components/pro-table/demos/column-control/',
              },
            ],
          },
        ],
      },
      {
        text: 'ProComponentProvider',
        items: [
          {
            text: 'ProComponentProvider文档',
            link: '/antd-vue-pro/components/pro-component-provider/',
          },
          {
            text: '使用示例',
            items: [
              {
                text: '基础使用',
                link: '/antd-vue-pro/components/pro-component-provider/demos/basic/',
              },
            ],
          },
        ],
      },
    ],
  },
];

const antdvNextProSidebar = [
  {
    text: '指南',
    items: [
      { text: '介绍', link: '/antdv-next-pro/guide/introduction' },
      { text: '快速开始', link: '/antdv-next-pro/guide/getting-started' },
    ],
  },
  {
    text: '组件',
    items: [
      {
        text: 'ProForm',
        items: [
          { text: 'ProForm文档', link: '/antdv-next-pro/components/pro-form/' },
          {
            text: '使用示例',
            items: [
              {
                text: '基础表单',
                link: '/antdv-next-pro/components/pro-form/demos/basic/',
              },
              {
                text: '复杂表单',
                link: '/antdv-next-pro/components/pro-form/demos/complex/',
              },
              {
                text: '使用自定义组件',
                link: '/antdv-next-pro/components/pro-form/demos/custom-component/',
              },
              {
                text: '处理逻辑联动',
                link: '/antdv-next-pro/components/pro-form/demos/linkage/',
              },
              {
                text: '全部组件',
                link: '/antdv-next-pro/components/pro-form/demos/all-components/',
              },
              {
                text: '高级：拓展、覆盖组件',
                link: '/antdv-next-pro/components/pro-form/demos/advanced-component-typing/',
              },
              {
                text: '扩展：容器嵌套',
                link: '/antdv-next-pro/components/pro-form/demos/extension-containers/',
              },
              {
                text: '扩展：嵌套字段',
                link: '/antdv-next-pro/components/pro-form/demos/extension-nested-fields/',
              },
              {
                text: '扩展：属性与样式',
                link: '/antdv-next-pro/components/pro-form/demos/extension-attrs-styles/',
              },
            ],
          },
        ],
      },
      {
        text: 'ProTable',
        items: [
          {
            text: 'ProTable文档',
            link: '/antdv-next-pro/components/pro-table/',
          },
          {
            text: '使用示例',
            items: [
              {
                text: '基础表格',
                link: '/antdv-next-pro/components/pro-table/demos/basic/',
              },
              {
                text: '表格配置项',
                link: '/antdv-next-pro/components/pro-table/demos/configurable/',
              },
              {
                text: '单元格省略 Tooltip',
                link: '/antdv-next-pro/components/pro-table/demos/ellipsis-tooltip/',
              },
              {
                text: '列控制与持久化',
                link: '/antdv-next-pro/components/pro-table/demos/column-control/',
              },
            ],
          },
        ],
      },
      {
        text: 'ProComponentProvider',
        items: [
          {
            text: 'ProComponentProvider文档',
            link: '/antdv-next-pro/components/pro-component-provider/',
          },
        ],
      },
    ],
  },
];

const elementPlusProSidebar = [
  {
    text: '指南',
    items: [
      { text: '介绍', link: '/element-plus-pro/guide/introduction' },
      { text: '快速开始', link: '/element-plus-pro/guide/getting-started' },
    ],
  },
  {
    text: '组件',
    items: [
      {
        text: 'ProForm',
        items: [
          {
            text: 'ProForm文档',
            link: '/element-plus-pro/components/pro-form/',
          },
          {
            text: '使用示例',
            items: [
              {
                text: '基础表单',
                link: '/element-plus-pro/components/pro-form/demos/basic/',
              },
              {
                text: '复杂表单',
                link: '/element-plus-pro/components/pro-form/demos/complex/',
              },
              {
                text: '使用自定义组件',
                link: '/element-plus-pro/components/pro-form/demos/custom-component/',
              },
              {
                text: '处理逻辑联动',
                link: '/element-plus-pro/components/pro-form/demos/linkage/',
              },
              {
                text: '全部组件',
                link: '/element-plus-pro/components/pro-form/demos/all-components/',
              },
              {
                text: '高级：拓展、覆盖组件',
                link: '/element-plus-pro/components/pro-form/demos/advanced-component-typing/',
              },
              {
                text: '扩展：容器嵌套',
                link: '/element-plus-pro/components/pro-form/demos/extension-containers/',
              },
              {
                text: '扩展：嵌套字段',
                link: '/element-plus-pro/components/pro-form/demos/extension-nested-fields/',
              },
              {
                text: '扩展：属性与样式',
                link: '/element-plus-pro/components/pro-form/demos/extension-attrs-styles/',
              },
            ],
          },
        ],
      },
      {
        text: 'ProTable',
        items: [
          {
            text: 'ProTable文档',
            link: '/element-plus-pro/components/pro-table/',
          },
          {
            text: '使用示例',
            items: [
              {
                text: '基础表格',
                link: '/element-plus-pro/components/pro-table/demos/basic/',
              },
              {
                text: '表格配置项',
                link: '/element-plus-pro/components/pro-table/demos/configurable/',
              },
              {
                text: 'Columns 渲染',
                link: '/element-plus-pro/components/pro-table/demos/columns-render/',
              },
              {
                text: '列控制与持久化',
                link: '/element-plus-pro/components/pro-table/demos/column-control/',
              },
            ],
          },
        ],
      },
      {
        text: 'ProComponentProvider',
        items: [
          {
            text: 'ProComponentProvider文档',
            link: '/element-plus-pro/components/pro-component-provider/',
          },
          {
            text: '使用示例',
            items: [
              {
                text: '基础使用',
                link: '/element-plus-pro/components/pro-component-provider/demos/basic/',
              },
            ],
          },
        ],
      },
    ],
  },
];

const vantProSidebar = [
  {
    text: '指南',
    items: [
      { text: '介绍', link: '/vant-pro/guide/introduction' },
      { text: '快速开始', link: '/vant-pro/guide/getting-started' },
    ],
  },
  {
    text: '组件',
    items: [
      {
        text: 'ProForm',
        items: [
          { text: 'ProForm文档', link: '/vant-pro/components/pro-form/' },
          {
            text: '使用示例',
            items: [
              {
                text: '基础表单',
                link: '/vant-pro/components/pro-form/demos/basic/',
              },
              {
                text: '复杂表单',
                link: '/vant-pro/components/pro-form/demos/complex/',
              },
              {
                text: '使用自定义组件',
                link: '/vant-pro/components/pro-form/demos/custom-component/',
              },
              {
                text: '处理逻辑联动',
                link: '/vant-pro/components/pro-form/demos/linkage/',
              },
              {
                text: '弹层字段',
                link: '/vant-pro/components/pro-form/demos/popup/',
              },
              {
                text: '全部组件',
                link: '/vant-pro/components/pro-form/demos/all-components/',
              },
              {
                text: '高级：拓展、覆盖组件',
                link: '/vant-pro/components/pro-form/demos/advanced-component-typing/',
              },
              {
                text: '扩展：容器嵌套',
                link: '/vant-pro/components/pro-form/demos/extension-containers/',
              },
              {
                text: '扩展：嵌套字段',
                link: '/vant-pro/components/pro-form/demos/extension-nested-fields/',
              },
              {
                text: '扩展：自定义展示',
                link: '/vant-pro/components/pro-form/demos/extension-display-render/',
              },
              {
                text: '扩展：字段插槽',
                link: '/vant-pro/components/pro-form/demos/extension-field-slots/',
              },
            ],
          },
        ],
      },
      {
        text: 'ProComponentProvider',
        items: [
          {
            text: 'ProComponentProvider文档',
            link: '/vant-pro/components/pro-component-provider/',
          },
          {
            text: '使用示例',
            items: [
              {
                text: '基础使用',
                link: '/vant-pro/components/pro-component-provider/demos/basic/',
              },
            ],
          },
        ],
      },
    ],
  },
];

const antdvNextMobileProSidebar = [
  {
    text: '指南',
    items: [
      { text: '介绍', link: '/antdv-next-mobile-pro/guide/introduction' },
      {
        text: '快速开始',
        link: '/antdv-next-mobile-pro/guide/getting-started',
      },
    ],
  },
  {
    text: '组件',
    items: [
      {
        text: 'ProForm',
        items: [
          {
            text: 'ProForm文档',
            link: '/antdv-next-mobile-pro/components/pro-form/',
          },
          {
            text: '使用示例',
            items: [
              {
                text: '基础表单',
                link: '/antdv-next-mobile-pro/components/pro-form/demos/basic/',
              },
              {
                text: '复杂表单',
                link: '/antdv-next-mobile-pro/components/pro-form/demos/complex/',
              },
              {
                text: '使用自定义组件',
                link: '/antdv-next-mobile-pro/components/pro-form/demos/custom-component/',
              },
              {
                text: '处理逻辑联动',
                link: '/antdv-next-mobile-pro/components/pro-form/demos/linkage/',
              },
              {
                text: '弹层字段',
                link: '/antdv-next-mobile-pro/components/pro-form/demos/popup/',
              },
              {
                text: '弹层进阶',
                link: '/antdv-next-mobile-pro/components/pro-form/demos/popup-advanced/',
              },
              {
                text: '全部组件',
                link: '/antdv-next-mobile-pro/components/pro-form/demos/all-components/',
              },
              {
                text: '高级：拓展、覆盖组件',
                link: '/antdv-next-mobile-pro/components/pro-form/demos/advanced-component-typing/',
              },
              {
                text: '扩展：容器嵌套',
                link: '/antdv-next-mobile-pro/components/pro-form/demos/extension-containers/',
              },
              {
                text: '扩展：嵌套字段',
                link: '/antdv-next-mobile-pro/components/pro-form/demos/extension-nested-fields/',
              },
              {
                text: '扩展：自定义展示',
                link: '/antdv-next-mobile-pro/components/pro-form/demos/extension-display-render/',
              },
              {
                text: '扩展：属性与样式',
                link: '/antdv-next-mobile-pro/components/pro-form/demos/extension-attrs-styles/',
              },
            ],
          },
        ],
      },
      {
        text: 'ProComponentProvider',
        items: [
          {
            text: 'ProComponentProvider文档',
            link: '/antdv-next-mobile-pro/components/pro-component-provider/',
          },
          {
            text: '使用示例',
            items: [
              {
                text: '基础使用',
                link: '/antdv-next-mobile-pro/components/pro-component-provider/demos/basic/',
              },
              {
                text: '内置文案语言切换',
                link: '/antdv-next-mobile-pro/components/pro-component-provider/demos/locale/',
              },
            ],
          },
        ],
      },
    ],
  },
];

// https://vitepress.dev/reference/site-config
export default defineConfig({
  base: process.env.GITHUB_REPOSITORY
    ? `/${process.env.GITHUB_REPOSITORY.split('/')[1]}/`
    : '/',
  title: 'Qin UI Pro',
  description: '基于 Vue3 UI 组件库二次封装的高级组件集合',
  themeConfig: {
    search: {
      provider: 'local',
    },
    nav: [
      { text: '首页', link: '/' },
      { text: 'AI 编码助手', link: '/ai-integration-guide' },
      {
        // 五个适配包的入口收纳进下拉，避免导航宽度随包数量线性增长
        text: '组件库',
        items: [
          {
            text: 'antdv-next-pro',
            link: '/antdv-next-pro/guide/introduction',
          },
          {
            text: 'antd-vue-pro',
            link: '/antd-vue-pro/guide/introduction',
          },
          {
            text: 'element-plus-pro',
            link: '/element-plus-pro/guide/introduction',
          },
          {
            text: 'vant-pro',
            link: '/vant-pro/guide/introduction',
          },
          {
            text: 'antdv-next-mobile-pro',
            link: '/antdv-next-mobile-pro/guide/introduction',
          },
        ],
      },
    ],
    sidebar: {
      '/antdv-next-mobile-pro/': antdvNextMobileProSidebar,
      '/vant-pro/': vantProSidebar,
      '/antdv-next-pro/': antdvNextProSidebar,
      '/antd-vue-pro/': antdVueProSidebar,
      '/element-plus-pro/': elementPlusProSidebar,
    },
    socialLinks: [
      {
        icon: 'github',
        link: 'https://github.com/dufan3715/pro-components',
      },
    ],
  },
  vite: {
    optimizeDeps: {
      include: [
        'vant',
        '@qin-ui/vant-pro',
        '@antdv-next/mobile',
        '@qin-ui/antdv-next-mobile-pro',
        'ant-design-vue',
        '@ant-design/icons-vue',
        '@qin-ui/antd-vue-pro',
        'antdv-next',
        '@qin-ui/antdv-next-pro',
        'element-plus',
        '@qin-ui/element-plus-pro',
      ],
    },
    ssr: {
      noExternal: [
        'vant',
        '@qin-ui/vant-pro',
        '@antdv-next/mobile',
        '@qin-ui/antdv-next-mobile-pro',
        'ant-design-vue',
        '@ant-design/icons-vue',
        '@qin-ui/antd-vue-pro',
        'antdv-next',
        '@qin-ui/antdv-next-pro',
        'element-plus',
        '@qin-ui/element-plus-pro',
      ],
    },
  },
});
