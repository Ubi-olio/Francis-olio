---
title: "浅探 RUA：机器人每一步由谁决定？"
date: 2026-12-12 13:13:00
tags:
  - RUA
  - VLA
  - 具身智能
categories:
  - 技术
---

## 为什么最近关注 RUA？

RUA 值得关注，是因为它可以复用通用模型的视觉理解、推理和工具使用能力，让模型在现场组合机器人已有的能力。比如用户临时改了积木排序规则，模型可以改先后顺序、重新看桌面，发现抓空后换个抓取位姿。已有的感知和运动工具可以继续用，部分方案也因此可以省下针对任务采集机器人示范的成本。

我这个时候就很想弄清楚，结构和VLA有什么区别？下面用三张图看清楚：**模型到底给了底层什么？**

<!-- more -->

## RT-2 / OpenVLA：给下一步末端增量
<div class="paper-diagram"><svg role="img" aria-label="机器人控制链路" viewBox="0 0 660 288" style="min-width:0;max-width:660px;margin:auto" xmlns="http://www.w3.org/2000/svg"><rect x="125" y="3" width="410" height="39" rx="9" fill="#526ca5" fill-opacity=".09" stroke="#526ca5"/><text x="330" y="28" text-anchor="middle" fill="currentColor" font-size="24">图像 + 任务</text><path d="M330 43v29m-5 -6 5 6 5 -6" fill="none" stroke="#526ca5" stroke-width="2"/><text x="346" y="64" fill="currentColor" font-size="20"></text><rect x="125" y="75" width="410" height="39" rx="9" fill="#526ca5" fill-opacity=".09" stroke="#526ca5"/><text x="330" y="100" text-anchor="middle" fill="currentColor" font-size="24">RT-2 / OpenVLA · 单步动作 token</text><path d="M330 115v29m-5 -6 5 6 5 -6" fill="none" stroke="#526ca5" stroke-width="2"/><text x="346" y="136" fill="currentColor" font-size="20">解码</text><rect x="125" y="147" width="410" height="39" rx="9" fill="#526ca5" fill-opacity=".09" stroke="#526ca5"/><text x="330" y="172" text-anchor="middle" fill="currentColor" font-size="24">末端位移 / 旋转 + 夹爪指令</text><path d="M330 187v29m-5 -6 5 6 5 -6" fill="none" stroke="#526ca5" stroke-width="2"/><text x="346" y="208" fill="currentColor" font-size="20">IK（末端 → 关节）</text><rect x="125" y="219" width="410" height="39" rx="9" fill="#526ca5" fill-opacity=".09" stroke="#526ca5"/><text x="330" y="244" text-anchor="middle" fill="currentColor" font-size="24">关节目标 → 底层控制器</text></svg></div>

模型每轮决定末端移动多少、旋转多少，以及夹爪怎么动。若底层接收关节目标，可用 IK 换算。运动中的小步方向由模型反复预测。

## π₀.₅：给一段关节目标
<div class="paper-diagram"><svg role="img" aria-label="机器人控制链路" viewBox="0 0 660 360" style="min-width:0;max-width:660px;margin:auto" xmlns="http://www.w3.org/2000/svg"><rect x="125" y="3" width="410" height="39" rx="9" fill="#526ca5" fill-opacity=".09" stroke="#526ca5"/><text x="330" y="28" text-anchor="middle" fill="currentColor" font-size="24">图像 + 总任务</text><path d="M330 43v29m-5 -6 5 6 5 -6" fill="none" stroke="#526ca5" stroke-width="2"/><text x="346" y="64" fill="currentColor" font-size="20"></text><rect x="125" y="75" width="410" height="39" rx="9" fill="#bf3546" fill-opacity=".09" stroke="#bf3546"/><text x="330" y="100" text-anchor="middle" fill="currentColor" font-size="24">高层模型 · 选出子任务</text><path d="M330 115v29m-5 -6 5 6 5 -6" fill="none" stroke="#bf3546" stroke-width="2"/><text x="346" y="136" fill="currentColor" font-size="20">「拿起杯子」</text><rect x="125" y="147" width="410" height="39" rx="9" fill="#bf3546" fill-opacity=".09" stroke="#bf3546"/><text x="330" y="172" text-anchor="middle" fill="currentColor" font-size="24">动作专家 ← 图像 + 机器人状态</text><path d="M330 187v29m-5 -6 5 6 5 -6" fill="none" stroke="#bf3546" stroke-width="2"/><text x="346" y="208" fill="currentColor" font-size="20">生成动作块</text><rect x="125" y="219" width="410" height="39" rx="9" fill="#526ca5" fill-opacity=".09" stroke="#526ca5"/><text x="330" y="244" text-anchor="middle" fill="currentColor" font-size="24">50 步动作块 · 手臂关节目标</text><path d="M330 259v29m-5 -6 5 6 5 -6" fill="none" stroke="#526ca5" stroke-width="2"/><text x="346" y="280" fill="currentColor" font-size="20">PD 跟踪</text><rect x="125" y="291" width="410" height="39" rx="9" fill="#526ca5" fill-opacity=".09" stroke="#526ca5"/><text x="330" y="316" text-anchor="middle" fill="currentColor" font-size="24">底层控制器</text></svg></div>

在关节控制模式下，模型先预测子任务，再输出一段控制量。手臂部分已经是关节目标，可以直接由 PD 跟踪。这条链路省去了末端到关节的 IK 换算。[π₀.₅ §IV](https://arxiv.org/html/2504.16054v1#S4)

## RUA：把目标位姿交给运动工具
<div class="paper-diagram"><svg role="img" aria-label="机器人控制链路" viewBox="0 0 660 360" style="min-width:0;max-width:660px;margin:auto" xmlns="http://www.w3.org/2000/svg"><rect x="125" y="3" width="410" height="39" rx="9" fill="#526ca5" fill-opacity=".09" stroke="#526ca5"/><text x="330" y="28" text-anchor="middle" fill="currentColor" font-size="24">图像 + 任务 + 工具表</text><path d="M330 43v29m-5 -6 5 6 5 -6" fill="none" stroke="#526ca5" stroke-width="2"/><text x="346" y="64" fill="currentColor" font-size="20"></text><rect x="125" y="75" width="410" height="39" rx="9" fill="#bf3546" fill-opacity=".09" stroke="#bf3546"/><text x="330" y="100" text-anchor="middle" fill="currentColor" font-size="24">通用多模态模型 · 选工具和参数</text><path d="M330 115v29m-5 -6 5 6 5 -6" fill="none" stroke="#bf3546" stroke-width="2"/><text x="346" y="136" fill="currentColor" font-size="20">函数调用</text><rect x="125" y="147" width="410" height="39" rx="9" fill="#bf3546" fill-opacity=".09" stroke="#bf3546"/><text x="330" y="172" text-anchor="middle" fill="currentColor" font-size="24">move(目标位姿)</text><path d="M330 187v29m-5 -6 5 6 5 -6" fill="none" stroke="#bf3546" stroke-width="2"/><text x="346" y="208" fill="currentColor" font-size="20">由后端执行</text><rect x="125" y="219" width="410" height="39" rx="9" fill="#526ca5" fill-opacity=".09" stroke="#526ca5"/><text x="330" y="244" text-anchor="middle" fill="currentColor" font-size="24">关节轨迹 → 底层控制器</text><path d="M330 259v29m-5 -6 5 6 5 -6" fill="none" stroke="#526ca5" stroke-width="2"/><text x="346" y="280" fill="currentColor" font-size="20"></text><rect x="125" y="291" width="410" height="39" rx="9" fill="#526ca5" fill-opacity=".09" stroke="#526ca5"/><text x="330" y="316" text-anchor="middle" fill="currentColor" font-size="24">新观测与结果 ↺ 返回模型</text></svg></div>

以 uni-robot-agent 的直接工具调用为例，模型选择目标位姿并调用运动工具。工具后端负责从当前位置运动到该目标，模型拿到反馈后再决定下一步。[工具与后端接口](https://github.com/Open-RUA/uni-robot-agent/blob/main/docs/integrations.md)

## 目标位姿长什么样？

<div class="paper-note">
<p><strong><code>[x, y, z, roll, pitch, yaw]</code></strong></p>
<p>uni-robot-agent 的 <code>move</code> 接收世界坐标系下的绝对位姿。前三项是目标位置；后三项是目标朝向，使用固定轴 XYZ 欧拉角，单位为弧度。内部再把朝向转成四元数。</p>
</div>

例如 <code>[0.40, 0.10, 0.20, 0, 0, 1.57]</code> 指定夹爪要到的一个位置和朝向。它描述的是「到哪里、朝哪边」，沿途怎么走由后端处理。

看到这个六维向量，我第一反应是，它和 RT-1、RT-2 的手臂控制量看起来很像，都是三个位置相关的量加三个旋转量。那区别在哪？**RT-2 给的是整段运动中的下一小步，RUA 的 <code>move</code> 给的是这一次运动的终点。** 比如夹爪现在在 <code>x = 0.30 m</code>，RT-2 可以先给 <code>Δx = +0.01 m</code>，执行后再根据新画面决定下一步。RUA 直接给 <code>x = 0.40 m</code> 和目标朝向，让运动后端负责这次调用的中间运动。如果 RUA 每次也只给很近的目标、执行一步就重新观察，两条链路在运动层的分工就会接近。[RT-2 动作表示](https://arxiv.org/html/2307.15818v1#S3) · [uni-robot-agent 位姿接口](https://github.com/Open-RUA/uni-robot-agent/blob/main/docs/integrations.md)

### 把中间轨迹交出去，会不会又回到 SayCan？

弄清这个区别后，我反而多了一个疑问。RUA 把每一步怎么走交给运动后端，大模型做的控制决策变少了。**少做这些决策，机器人就能做得更好吗？**

这让我想到 [SayCan](https://say-can.github.io/)。在抓积木的例子里，它的高层从已有技能中选出「拿起蓝块」这样的子任务，技能策略负责完成抓取。我当时就觉得，如果抓取已经由底层技能解决，大模型在这一步的作用主要是选技能。没有什么用。RUA 如果也只调用一个完整的抓取函数，分工就很接近。

如果给 RUA 的是相机、末端移动和夹爪开合，模型还要自己决定从哪侧靠近、手腕怎么转、什么时候夹紧。抓空后，它也可以重新看一眼，再换个目标位姿。这给了 Agent 一个发挥工具调用能力的机会。**我还想看的是，它能否靠观察、组合工具和失败重试处理更多变化，还是大部分收益已经来自工具背后的控制。** 光看它能把目标位姿传给 <code>move</code>，还回答不了这个问题。

## 接下来读什么

这篇先把控制链路理清，下面几项工作留待逐篇阅读。重点想核对的是哪些方案需要示范，以及推理加速测的是哪一段。

- **做工具层。** [uni-robot-agent](https://openrua.ai/uni-robot-agent) 统一感知、运动和反馈接口，展示了现成模型的零样本操作能力。[HexaShell](https://hexafuture.ai/blog/hexashell-universal/) 让模型用 Python 组合少量机器人接口。
- **训练和加速开源模型。** [PEAR](https://mit-han-lab.github.io/pear-blog/paper.pdf) 用仿真强化学习训练 Qwen，无需示范。[Fast-RUA](https://arxiv.org/abs/2612.06021) 用专家轨迹做监督微调，再做仿真强化学习。[FlashRobo](https://xiyuanyang45.github.io/FlashRobo/paper/FlashRobo.pdf) 从 PEAR 出发缩短模型每轮的决策等待。
