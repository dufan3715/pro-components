---
aside: false
---

# 内置文案语言切换

ProForm 内置的占位符文案默认跟随宿主 `ConfigProvider` 的 `locale` 自动切换；如需覆盖个别文案，可通过 `ProComponentProvider` 的 `locale` prop 按 key 覆盖。

<script setup>
import Demo from './demo.vue'
</script>

::: info 实现方式

1. 通过宿主 `ConfigProvider` 的 `locale` 切换语言（如 `zh_CN` / `en_US`）
2. 本包内置文案自动跟随切换，无需任何额外配置
3. 如需覆盖个别文案，可通过 `ProComponentProvider :locale` 按 key 覆盖（如 `{ 'input.placeholder': 'Type here' }`）

:::

### 语言切换

<br />

<ClientOnly>
  <MobileDemoFrame class="vp-raw">
    <Demo />
  </MobileDemoFrame>
</ClientOnly>

### 代码实现

<<< ./demo.vue
