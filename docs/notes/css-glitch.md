---
title: CSS 文字故障抖动
date: 2026-12-11
---

# CSS 文字故障抖动（rgb-glitch）

> 复刻自 `gamexx.cc` 游戏详情页标题的 `rgb-glitch` 动画。
> 完整源码见文末「九、完整实现」，末尾有实时渲染可直接调参
> 记录时间：2026-12-11

---

## 一、效果构成

画面只有一条动画在起作用，其余都是陪衬。核心是**超长静默 + 极短爆发**。

关键帧原始数据（从目标站点直接读取，非目测）：

```
animation: rgb-glitch 5s ease infinite
```

![动画时间分布](/images/timeline.svg)

**前 92% 完全静止**（`text-shadow: none`、`transform: translate(0)`），最后 8% 的五帧里集中发生位移与重影偏移。

> 这是这个效果区别于普通"抖动"的根本。持续抖动只是噪声；4.6 秒静止 + 0.4 秒爆发，才像"闪了一下"。

读取线上站点关键帧的方法（CSS 动画同样支持 Web Animations API）：

```js
const h = document.querySelector('.movie_title');
h.getAnimations()[0].effect.getKeyframes()
```

---

## 二、时间轴写法

```css
@keyframes rgb-glitch {
  0%, 92%, 100% {
    transform: translate(0);
    text-shadow: none;
    opacity: 1;
  }
  /* 93% ~ 97% 见下 */
}
```

三个时间点合并成一条规则。因为 0% 和 92% 的值完全相同，前 4.6 秒每帧都在"从原点到原点"之间插值，画面纹丝不动。`100%` 再回到原点，是让 97% 之后平滑复位，而不是硬切。

爆发段每帧只隔 1%（约 50ms）：

```css
93% {
  transform: translate(calc(-.077em * var(--ga)), calc(.038em * var(--ga)));
  text-shadow:
    rgba(255, 0, 0, .8)   calc(-.115em * var(--ga)) 0 0,
    rgba(0, 255, 255, .8) calc( .115em * var(--ga)) 0 0;
  opacity: .9;
}
94% {
  transform: translate(calc(.115em * var(--ga)), calc(-.038em * var(--ga)));
  text-shadow:
    rgba(255, 0, 0, .9)   calc( .077em * var(--ga)) 0 0,
    rgba(0, 255, 255, .9) calc(-.077em * var(--ga)) 0 0;
  opacity: 1;
}
95% {
  transform: translate(calc(-.038em * var(--ga)), calc(.077em * var(--ga))) skewX(-2deg);
  text-shadow:
    rgba(255, 0, 0, .7)   calc(-.154em * var(--ga)) 0 0,
    rgba(0, 255, 255, .7) calc( .154em * var(--ga)) 0 0,
    rgba(0, 255, 0, .5)   0 calc(-.077em * var(--ga)) 0;
  opacity: .85;
}
96% {
  transform: translate(calc(.077em * var(--ga)), calc(-.077em * var(--ga))) skewX(3deg);
  text-shadow:
    rgba(255, 0, 0, .9)   calc( .192em * var(--ga)) 0 0,
    rgba(0, 255, 255, .9) calc(-.192em * var(--ga)) 0 0;
  opacity: 1;
}
97% {
  transform: translate(calc(.038em * var(--ga)));
  text-shadow:
    rgba(255, 0, 0, .6)   calc(-.077em * var(--ga)) 0 0,
    rgba(0, 255, 255, .6) calc( .077em * var(--ga)) 0 0;
  opacity: .95;
}
```

---

## 三、三个属性各管一件事

| 属性 | 写法 | 视觉结果 |
|---|---|---|
| `text-shadow` | 两组红青副本，`blur` 与 `spread` 都是 `0` | **硬边重影**，不是发光 |
| `transform` | `translate(x, y)` + `skewX(±2~3deg)` | 位置跳 + 字形被斜切成平行四边形 |
| `opacity` | 在 `.85` 与 `1` 之间反复 | 一瞬间变暗，像信号不稳 |

### text-shadow

```css
rgba(255, 0, 0, .8) -3px 0 0
/* 颜色            X偏移 Y偏移 模糊半径 */
```

**最后那个 `0` 是关键**。模糊半径一旦改成 `4px`，重影会糊成柔光，整个效果就从 glitch 变成霓虹灯。

95% 那一帧额外挂一组 `rgba(0, 255, 0, .5) 0 -2px 0`，所以闪过时带一点绿。

> 注意：多帧之间 `text-shadow` 列表长度不一致时，浏览器会按短的补 `rgba(...,0)` 做插值。实测 94%→95% 之间绿色层是从透明淡入的，而非突变。间隔只有 50ms，肉眼无感。

### transform

`translate` 负责位置乱跳（±13px 量级），`skewX` 负责形状被扯歪（±2.6px 量级）。角度一正一负连用是关键——先往左扯、再往右扯才有抽搐感；两帧同向就只是平移。

### opacity

`0.85 ~ 1` 来回，模拟信号不稳导致的一瞬变暗。

---

## 四、为什么用 `em` 而不是 `px`

原站标题 26px，偏移 3~5px。放到 86px 的标题上，如果照抄 `4px`，重影会细到看不出来。

换算成比例：

| 原站 px | em | 86px 字号下实际 |
|---|---|---|
| 1px | 0.038em | 3.3px |
| 2px | 0.077em | 6.7px |
| 3px | 0.115em | 9.9px |
| 4px | 0.154em | 13.3px |
| 5px | 0.192em | 16.6px |

`em` 相对当前 `font-size`，字号怎么变，重影与文字的相对比例恒定。

`calc(.154em * var(--ga))` 中的 `--ga` 即强度倍率，乘在 `em` 外面：1.0 为原站比例，2.0 翻倍。实测 1 → 2 时偏移精确从 `6.65px` 变为 `13.3px`。

---

## 五、skewX 深入

### 公式

`skewX(θ)` 的矩阵只填了一个非对角元：

```
| 1  tanθ  0 |
| 0    1    0 |   →   matrix(1, 0, tanθ, 1, 0, 0)
| 0    0    1 |            a    b   c   d
```

展开后：

```
x' = x + tanθ · y
y' = y
```

**只有 `x` 被改写，`y` 原封不动**——每个点还留在自己那一行，只是被横向推走。推力大小依赖 `y`，这才是"斜切"而非"整体平移"的原因。

![skewX 几何过程](/images/skew.svg)

`transform-origin` 默认在元素中心，所以 `y` 以中心为零点：上半部为负、下半部为正，两端位移方向相反。图中 `θ=20°`、`tanθ=0.364`、半高 80px，两端各偏 `29px`，正好对上。

把原点改成 `top`，就变成"顶点钉死、整块向下倒"的多米诺效果。

### 为什么字会"变形"

因为每行的平移量不同，轮廓被逐行错开：

| 笔画方向 | skew 之后 |
|---|---|
| 横笔画 | 长度**完全不变**，只是整条被推到别的位置 |
| 竖笔画 | 变成平行斜线，长度变长（斜边 > 垂直边） |
| 圆 / 圆弧 | 被压成椭圆，正圆变扁圆 |

一个圆的每一行都被推走不同距离，累积起来就是椭圆。这也是浏览器合成的伪斜体看起来廉价的原因——字号一大圆弧就走样。

真正的 italic 是设计师**重新画过**的：骨架倾斜的同时，圆角、撇捺、衬线都单独调整，笔画粗细重新分配。`skew` 只是数学剪切。

### demo 中的实际数值

| 帧 | 角度 | `tanθ` | 半高 49.7px 时端部位移 |
|---|---|---|---|
| 95% | −2° | −0.0349 | 约 ∓1.7px |
| 96% | +3° | +0.0524 | 约 ±2.6px |

对比同期 `translate` 的 ±13px，`skew` 只贡献不到 3px——但它负责的是"形状被扯歪"，没有它就只是单纯位移。

---

## 六、变量与 JS 联动

```css
:root { --ga: 1; --gdur: 5s; }
.title { animation: rgb-glitch var(--gdur) ease infinite; }
```

```js
document.documentElement.style.setProperty('--ga', v);
```

**`var()` 写在 `@keyframes` 里也会实时重算**，不需要重启动画。实测拖动滑块时 computed 值即时变化。

若哪天发现动画里的变量改不动，通常是写进了不支持的位置（例如 `animation-name` 本身不能用变量）。

重播动画（"抖一下"按钮）：

```js
el.style.animation = 'none';
void el.offsetWidth;      // 强制 reflow
el.style.animation = '';  // 恢复 CSS 里的定义，动画从 0% 重新开始
```

---

## 七、坑位清单

1. **`text-shadow` 的 blur 不能加**。加了就从"硬边重影"变成"柔光发光"，风格全变。
2. **大字号必须用 `em`**。按 px 照抄会导致重影与文字脱节。
3. **同一元素多个动画改同一属性时，动画列表靠后的优先**。可用这点在 `.jolt` 状态追加第三个动画覆盖常驻微抖，无需 JS 改内联样式。
4. **`skew` 不改变布局盒尺寸**。倾斜后的视觉边缘会溢出原始盒模型，可能顶出容器出现横向滚动条。外层需 `overflow: hidden`。
5. **`animationend` 会从子元素冒泡**。父元素监听时要判断 `e.animationName`，`infinite` 动画不会触发该事件，不会误判。
6. **静态截图抓不到抖动瞬间**。验证方法：把动画暂停并定格到目标帧。
   ```js
   const a = el.getAnimations()[0];
   a.pause();
   a.currentTime = 5000 * 0.95;   // 定位到 95% 那一帧
   ```

---

## 八、参数速查

| 想改什么 | 改哪里 | 说明 |
|---|---|---|
| 抖多狠 | `--ga` | 0.2 ~ 3，1.0 为原站比例 |
| 多久抖一次 | `--gdur` | 1.5s ~ 10s，默认 5s |
| 抖的持续时间 | keyframes 里的 `92%` | 改大 = 静默更久、爆发更短 |
| 重影颜色 | 各帧 `text-shadow` 的 rgba | 红青是经典组合 |
| 字形歪多少 | 各帧 `skewX` 角度 | 建议 2~4deg，再大字形会崩 |
| 闪几下 | 65% ~ 100% 之间的帧数 | 每帧 1% ≈ 50ms |

> **间隔与持续时间在纯 CSS 循环里是绑定的**：爆发段占比固定为 8%，把 `--gdur` 调到 10s，抖动就会持续 0.8 秒，显得慢吞吞。若需要"高频 + 短促"，改用 JS 定时器触发一次性 class 动画，而不是靠 CSS 无限循环。


---

## 九、完整实现

单文件、零依赖，保存为 `.html` 双击就能跑。同目录下的 `demo.html` 即为可直接运行版本。

<details>
<summary>展开完整代码（约 400 行，含控制面板与背景装饰）</summary>

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>RGB Glitch 标题抖动</title>
<style>
  *, *::before, *::after { box-sizing: border-box; }
  html, body { height: 100%; margin: 0; }

  :root {
    --ga: 1;          /* 抖动幅度倍率 */
    --gdur: 5s;       /* 动画周期 */
  }

  body {
    background: #0b0d14;
    display: grid;
    place-items: center;
    overflow: hidden;
    font-family: "Montserrat", "Segoe UI", system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif;
    -webkit-font-smoothing: antialiased;
  }

  /* 背景光晕，别抢戏 */
  body::before {
    content: "";
    position: fixed;
    inset: 0;
    pointer-events: none;
    background:
      radial-gradient(ellipse 70% 55% at 50% 42%, rgba(72, 112, 200, .16), transparent 70%),
      radial-gradient(ellipse 55% 45% at 50% 102%, rgba(255, 70, 70, .07), transparent 70%);
  }

  .stage {
    position: relative;
    text-align: center;
    padding: 0 6vw;
  }

  /* ================= 标题 ================= */
  .title {
    margin: 0;
    font-size: clamp(2.2rem, 8vw, 5.4rem);
    font-weight: 700;
    line-height: 1.15;
    letter-spacing: .02em;
    color: #fff;
    white-space: nowrap;
    will-change: transform, opacity;
    animation: rgb-glitch var(--gdur) ease infinite;
  }

  /* 原站 rgb-glitch 的完整复刻：前 92% 静止，最后 8% 爆发 */
  @keyframes rgb-glitch {
    0%, 92%, 100% {
      transform: translate(0);
      text-shadow: none;
      opacity: 1;
    }
    93% {
      transform: translate(calc(-.077em * var(--ga)), calc(.038em * var(--ga)));
      text-shadow:
        rgba(255, 0, 0, .8) calc(-.115em * var(--ga)) 0 0,
        rgba(0, 255, 255, .8) calc(.115em * var(--ga)) 0 0;
      opacity: .9;
    }
    94% {
      transform: translate(calc(.115em * var(--ga)), calc(-.038em * var(--ga)));
      text-shadow:
        rgba(255, 0, 0, .9) calc(.077em * var(--ga)) 0 0,
        rgba(0, 255, 255, .9) calc(-.077em * var(--ga)) 0 0;
      opacity: 1;
    }
    95% {
      transform: translate(calc(-.038em * var(--ga)), calc(.077em * var(--ga))) skewX(-2deg);
      text-shadow:
        rgba(255, 0, 0, .7) calc(-.154em * var(--ga)) 0 0,
        rgba(0, 255, 255, .7) calc(.154em * var(--ga)) 0 0,
        rgba(0, 255, 0, .5) 0 calc(-.077em * var(--ga)) 0;
      opacity: .85;
    }
    96% {
      transform: translate(calc(.077em * var(--ga)), calc(-.077em * var(--ga))) skewX(3deg);
      text-shadow:
        rgba(255, 0, 0, .9) calc(.192em * var(--ga)) 0 0,
        rgba(0, 255, 255, .9) calc(-.192em * var(--ga)) 0 0;
      opacity: 1;
    }
    97% {
      transform: translate(calc(.038em * var(--ga)));
      text-shadow:
        rgba(255, 0, 0, .6) calc(-.077em * var(--ga)) 0 0,
        rgba(0, 255, 255, .6) calc(.077em * var(--ga)) 0 0;
      opacity: .95;
    }
  }

  .sub {
    margin: 22px 0 0;
    font-size: clamp(.75rem, 1.5vw, .9rem);
    letter-spacing: .22em;
    color: rgba(255, 255, 255, .32);
  }

  /* ================= 控制面板 ================= */
  .panel {
    position: fixed;
    left: 50%;
    bottom: 24px;
    transform: translateX(-50%);
    z-index: 10;
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 9px 16px;
    border-radius: 999px;
    background: rgba(255, 255, 255, .05);
    border: 1px solid rgba(255, 255, 255, .1);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    font-size: 13px;
    color: rgba(255, 255, 255, .55);
    user-select: none;
  }
  .panel label { display: flex; align-items: center; gap: 8px; white-space: nowrap; }
  .panel .val { min-width: 2.6em; color: rgba(255, 255, 255, .85); font-variant-numeric: tabular-nums; }

  .panel button {
    font: inherit;
    color: rgba(255, 255, 255, .88);
    background: rgba(255, 255, 255, .08);
    border: 1px solid rgba(255, 255, 255, .14);
    border-radius: 999px;
    padding: 6px 15px;
    cursor: pointer;
    transition: background .15s ease, transform .08s ease;
  }
  .panel button:hover { background: rgba(255, 255, 255, .17); }
  .panel button:active { transform: scale(.94); }

  input[type="range"] {
    -webkit-appearance: none;
    appearance: none;
    width: 96px;
    height: 3px;
    border-radius: 2px;
    background: rgba(255, 255, 255, .2);
    outline: none;
    cursor: pointer;
  }
  input[type="range"]::-webkit-slider-thumb {
    -webkit-appearance: none;
    width: 13px;
    height: 13px;
    border-radius: 50%;
    background: #fff;
    box-shadow: 0 0 9px rgba(140, 190, 255, .7);
  }
  input[type="range"]::-moz-range-thumb {
    width: 13px;
    height: 13px;
    border: 0;
    border-radius: 50%;
    background: #fff;
  }

  @media (max-width: 640px) {
    .panel { gap: 10px; padding: 8px 12px; font-size: 12px; }
    input[type="range"] { width: 66px; }
    .panel button { padding: 5px 11px; }
  }
</style>
</head>
<body>

  <div class="stage">
    <h1 class="title" id="title">生化危机</h1>
    <p class="sub">每 5 秒抖一下</p>
  </div>

  <div class="panel">
    <label>强度 <input type="range" id="amp" min="0.2" max="3" step="0.1" value="1" /><span class="val" id="ampVal">1.0</span></label>
    <label>间隔 <input type="range" id="dur" min="1.5" max="10" step="0.5" value="5" /><span class="val" id="durVal">5s</span></label>
    <button id="btn">抖一下</button>
  </div>

<script>
(function () {
  var title = document.getElementById('title');
  var root  = document.documentElement;
  var amp   = document.getElementById('amp');
  var ampVal = document.getElementById('ampVal');
  var dur   = document.getElementById('dur');
  var durVal = document.getElementById('durVal');

  amp.addEventListener('input', function () {
    var v = parseFloat(amp.value);
    root.style.setProperty('--ga', v);
    ampVal.textContent = v.toFixed(1);
  });

  dur.addEventListener('input', function () {
    var v = parseFloat(dur.value);
    root.style.setProperty('--gdur', v + 's');
    durVal.textContent = v.toFixed(1).replace(/\.0$/, '') + 's';
  });

  /* 立即重播一次（不改周期，只是把动画拨回 0） */
  function replay() {
    title.style.animation = 'none';
    void title.offsetWidth;
    title.style.animation = '';
  }
  document.getElementById('btn').addEventListener('click', replay);
  document.addEventListener('keydown', function (e) {
    if (e.code === 'Space') { e.preventDefault(); replay(); }
  });
})();
</script>

</body>
</html>
```

</details>

### 只要标题效果的最小结构

其余全部可删，保留这三段就够了：

```html
<h1 class="title">CINEMA</h1>
```

```css
:root { --ga: 1; --gdur: 5s; }

.title {
  font-size: clamp(2.2rem, 8vw, 5.4rem);
  font-weight: 700;
  color: #fff;
  white-space: nowrap;
  will-change: transform, opacity;
  animation: rgb-glitch var(--gdur) ease infinite;
}

/* @keyframes 见「二、时间轴写法」 */
```

背景光晕、控制面板、滑块样式都是可选装饰，与抖动本身无关。

### 强度与周期接线

```js
document.documentElement.style.setProperty('--ga', 1.6);   // 幅度
document.documentElement.style.setProperty('--gdur', '3s'); // 周期
```

---

## 十、PlayGround

<GlitchDemo />
