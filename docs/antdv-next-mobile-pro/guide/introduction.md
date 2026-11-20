# 介绍

`@qin-ui/antdv-next-mobile-pro` 是基于 [antdv-next mobile](https://m.antdv-next.com) 二次封装的移动端高级表单组件集合。宿主库采用与 [antdv-next](https://antdv-next.com) 同名的 API 设计（`model` + `rules`、`FormItem` 通过 `name` 关联字段、`value` / `v-model:value`），本包在其单元格（Cell）布局之上提供 Schema 驱动的表单渲染能力。

## 设计目标

- **高效开发**：通过 JSON Schema 配置直接渲染移动端表单，极大减少模板代码。
- **类型安全**：借助 TypeScript，`component` 取值直接映射宿主组件 Props，提供完善的类型推导。
- **灵活扩展**：支持自定义组件、`componentMap` 覆盖、`declare module` 声明合并。
- **移动端弹层**：任意控件可配置 `popup`，单元格展示摘要、弹层内渲染真实控件，确认写回 / 取消丢弃。
- **一致性**：复用宿主的单元格布局、`borderless` 输入形态与底部弹层选择器，视觉与交互与宿主组件保持一致。

## 主要组件

目前 `@qin-ui/antdv-next-mobile-pro` 提供以下核心组件：

- **ProForm**：配置式高级表单，支持 22 个内置数据录入组件、嵌套字段、动态插槽、字段联动与字段级弹层（`popup`）。
- **ProComponentProvider**：全局配置组件默认属性、自定义组件映射与内置文案。

> 本包是移动端表单库，**仅提供 ProForm + ProComponentProvider**，不含 ProTable。

## 与其它适配包的关系

| 包                                  | 宿主                  | 结构差异                                                                                   |
| ----------------------------------- | --------------------- | ------------------------------------------------------------------------------------------ |
| `@qin-ui/vant-pro`                  | Vant 4                | 「`van-field` 容器 + 内部控件」两层，选择类组件需 `popup: true` 借助共享弹层               |
| `@qin-ui/antdv-next-pro`            | antdv-next            | 桌面端 `labelCol` / `wrapperCol` 栅格布局，含 ProTable                                     |
| **`@qin-ui/antdv-next-mobile-pro`** | **antdv-next mobile** | **宿主 `FormItem` 单元格 + 控件两层；选择类组件自带底部弹层，其余控件可用 `popup` 加弹层** |

三者的字段 Schema、`useForm` 实例能力与 `ProComponentProvider` 优先级链（Field 属性 > 项目 Provider > 内置默认）保持一致，跨端迁移只需调整 `component` 取值与宿主组件属性。

## 谁在使用

适用于希望在 Vue 3 移动端（H5 / 混合应用）项目中，以配置驱动方式快速构建数据收集表单的开发者。
