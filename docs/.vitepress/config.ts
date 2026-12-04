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
  lang: 'zh-CN',
  head: [['link', { rel: 'icon', type: 'image/svg+xml', href: '/logo.svg' }]],
  lastUpdated: true,
  themeConfig: {
    logo: '/logo.svg',
    outline: {
      level: [2, 3],
      label: '本页目录',
    },
    docFooter: {
      prev: '上一篇',
      next: '下一篇',
    },
    sidebarMenuLabel: '菜单',
    returnToTopLabel: '回到顶部',
    darkModeSwitchLabel: '外观',
    lightModeSwitchTitle: '切换到浅色模式',
    darkModeSwitchTitle: '切换到深色模式',
    lastUpdated: {
      text: '最后更新于',
      formatOptions: {
        dateStyle: 'medium',
      },
    },
    editLink: {
      pattern:
        'https://github.com/dufan3715/pro-components/edit/main/docs/:path',
      text: '在 GitHub 上编辑此页',
    },
    footer: {
      message: '基于 MIT 许可证发布',
      copyright: 'Copyright © 2024-present Qin UI Pro',
    },
    search: {
      provider: 'local',
      options: {
        translations: {
          button: {
            buttonText: '搜索',
            buttonAriaLabel: '搜索',
          },
          modal: {
            displayDetails: '显示详细列表',
            resetButtonTitle: '清除查询条件',
            backButtonTitle: '关闭搜索',
            noResultsText: '没有找到结果：',
            footer: {
              selectText: '选择',
              selectKeyAriaLabel: '回车',
              navigateText: '切换',
              navigateUpKeyAriaLabel: '向上箭头',
              navigateDownKeyAriaLabel: '向下箭头',
              closeText: '关闭',
              closeKeyAriaLabel: 'Esc',
            },
          },
        },
      },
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
      {
        // 姊妹文档站：Vue Install 脚手架，部署在独立地址，外链由主题自动标记为外部链接
        text: 'Vue Install',
        link: 'https://dufan3715.github.io/vue-install/',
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
  markdown: {
    // 代码块统一使用暗色高亮主题，不随站点浅色 / 深色外观切换
    theme: 'github-dark',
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
