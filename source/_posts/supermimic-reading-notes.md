---
layout: post
title: "SuperMimic 阅读笔记：用一个可微世界模型训练人形机器人"
date: 2026-11-27 16:00:00
slug: supermimic-reading-notes
tags:
  - 具身智能
  - 世界模型
  - 强化学习
  - 论文笔记
categories:
  - 技术
---

**arXiv 首发** [2026-10-20](https://arxiv.org/abs/2610.28480v1) · **发表场合** [CoRL 2026，作者标注已录用为 Oral](https://arxiv.org/abs/2610.28480) · **阅读版本** [arXiv v3（2026-11-19）](https://arxiv.org/abs/2610.28480v3)

<div class="paper-summary">
<p><strong>问题—方法：</strong>大规模人形动作跟踪依赖大量物理仿真采样，训练成本很高；SuperMimic 学习不同动作共享的身体动力学，用一个快速、可微的世界模型展开轨迹，并将回报梯度传回控制策略。</p>
</div>

<!-- more -->

这份笔记先整理任务背景、参考数据和图 2 的训练闭环。策略内部网络与实验部分留待后续阅读补充。涉及具体张量拼接和终止规则时，同时参考官方当前实现，不把代码细节都视为论文 v3 明列的配置。

## 任务：让机器人跟踪人的运动

人类运动捕捉数据记录了丰富的走路、跳跃、舞蹈和翻滚动作。经过重定向，可以把这些动作适配到机器人的身体比例与关节结构，形成机器人参考轨迹。

但<strong>知道每一帧应该摆成什么姿势，不等于知道电机应该怎样控制</strong>。机器人还要克服惯性、重力和地面接触的影响，才能连续跟上轨迹。因此，真正要训练的是一个控制策略：根据实际自身情况和参考目标，持续输出关节控制指令。

主流大规模跟踪方法采用 PPO 等无模型强化学习，在物理仿真器里收集轨迹，根据奖励与优势估计改进策略。这条路线有效，但随动作库扩大，训练成本可能很高。已有研究也使用学习动力学与解析梯度；SuperMimic 的贡献并非首次提出可微模型，而是把这条路线扩展到大规模、可部署的人形全身控制。

作者抓住了一个观察：<strong>参考动作有很多种，但执行这些动作的是同一具身体，动力学可以共享。</strong>如果学会身体如何响应动作，就能在这个模型中反复训练策略。效率来自两方面：预测比物理仿真更快，而且模型可微，可以直接通过预测过程将回报梯度传回策略。

<div class="paper-diagram">
<svg xmlns="http://www.w3.org/2000/svg" width="800" height="440" viewBox="0 0 800 440" role="img" aria-labelledby="title desc">
<title id="title">从物理仿真采样训练，到通过世界模型更新策略</title><desc id="desc">上方蓝色是主流 PPO 采样回路；下方红色突出 SuperMimic 新增的世界模型与穿过模型的回报梯度。物理仿真器仍提供拟合数据。</desc>
<defs><marker id="blue" markerWidth="9" markerHeight="9" refX="8" refY="4" orient="auto"><path d="M0 0L8 4 0 8" fill="none" stroke="#5573ab"/></marker><marker id="red" markerWidth="9" markerHeight="9" refX="8" refY="4" orient="auto"><path d="M0 0L8 4 0 8" fill="none" stroke="#bf3546"/></marker></defs>
<rect width="800" height="440" rx="12" fill="#fafcff"/>
<g font-family="system-ui,sans-serif" fill="#263b62" text-anchor="middle">
<text x="34" y="35" text-anchor="start" font-size="19" font-weight="600">PPO：在物理仿真中采样，用奖励估计策略更新方向</text>
<g fill="#edf2fb" stroke="#95A9D8" stroke-width="1.5"><rect x="30" y="65" width="160" height="54" rx="6"/><rect x="310" y="65" width="170" height="54" rx="6"/><rect x="600" y="65" width="170" height="54" rx="6"/></g>
<g font-size="17"><text x="110" y="98">策略</text><text x="395" y="98">物理仿真器</text><text x="685" y="98">轨迹与奖励</text></g>
<path d="M190 92H307 M480 92H597 M685 121V160H110V123" fill="none" stroke="#5573ab" stroke-width="2" marker-end="url(#blue)"/>
<text x="395" y="151" font-size="15">根据采样回报进行 PPO 更新；不穿过仿真器求导</text>
<text x="34" y="218" text-anchor="start" font-size="19" font-weight="600">SuperMimic：新增可微世界模型，承担想象轨迹与梯度计算</text>
<g fill="#edf2fb" stroke="#95A9D8" stroke-width="1.5"><rect x="30" y="250" width="160" height="60" rx="6"/><rect x="600" y="250" width="170" height="60" rx="6"/></g>
<rect x="310" y="250" width="170" height="60" rx="6" fill="#fbeef0" stroke="#bf3546" stroke-width="2"/>
<g font-size="17"><text x="110" y="276">策略</text><text x="110" y="298" font-size="14">此阶段更新参数</text><text x="395" y="276" fill="#bf3546">新增：世界模型</text><text x="395" y="298" font-size="14">此阶段固定权重</text><text x="685" y="276">回报</text><text x="685" y="298" font-size="14">奖励 + critic</text></g>
<path d="M190 279H307 M480 279H597" fill="none" stroke="#5573ab" stroke-width="2" marker-end="url(#blue)"/>
<path d="M685 313V350H110V313" fill="none" stroke="#bf3546" stroke-width="2" marker-end="url(#red)"/>
<text x="397" y="342" fill="#bf3546" font-size="16">新增：梯度穿过世界模型，传回策略</text>
<text x="400" y="398" font-size="16">物理仿真器仍持续采样 → 经验池 → 拟合世界模型</text>
<text x="400" y="425" fill="#596b87" font-size="13">根据论文 §3 整理；为训练方式对比，不是部署流程或原论文图</text>
</g></svg>
</div>

<p class="paper-caption">根据论文 §3 自行整理。蓝色为通用控制与采样链路，红色为本文强调的模型与梯度路径；不是历史上首次使用世界模型的声明。</p>

<aside class="paper-note">
<p class="paper-callout-title">“可微”说的是谁？</p>
<p>这里说的是<strong>学到的世界模型可微</strong>。本文不对物理仿真器求导，也不要求它提供梯度。物理仿真器仍持续生成数据，用来拟合世界模型；大量策略更新则在模型中进行。</p>
</aside>

## 参考数据从哪里来

SuperMimic 使用 <a href="https://huggingface.co/datasets/bones-studio/seed">BONES-SEED</a> 中已经重定向到 Unitree G1 的动作数据。<strong>G1 版本由数据集发布方提供</strong>，不是 SuperMimic 从人体骨架重新完成所有重定向；数据集说明感谢 NVIDIA 提供 SOMA 与 G1 重定向结果。

官方 G1 动作以 CSV 提供。当前配套转换脚本要求每行包含根部位置、根部四元数与 29 个关节角，共 36 列；读取后进行帧率重采样、计算速度，再保存为训练所需的轨迹格式。不能把原始 CSV 与处理后的 NPZ 字段混为一谈。

### 根部与 29 个关节是什么

G1 的 29 个自由度由双腿 12 个、腰部 3 个、双臂 14 个构成。这里数的是可独立控制的转动自由度，而不是 29 个外观上的连接位置：例如同一个髋部需要用 3 个角度描述不同方向的转动。

<strong>根部是骨盆刚体 pelvis。</strong>根部位置和朝向决定机器人整体在空间中的位置与朝向；关节角决定各连杆相对根部怎样摆放。只知道关节角，无法区分姿势相同的机器人是在地面上，还是整体悬在空中。根部也不等于整机重心，不是第 30 个电机关节。

![G1 的 29 个关节自由度与骨盆根部：红圈标出 pelvis 刚体区域，中文标明各部位的自由度数量](/images/supermimic-reading-notes/g1-joints-pelvis-annotated.png)

<p class="paper-caption">宇树《G1 用户手册》第 5 页原图，经 AI 添加中文标注。红圈标出骨盆刚体区域，并非精确坐标原点；蓝字表示各部位的自由度数量，不是逐关节编号。<a href="https://marketing.unitree.com/article/en/G1/User_Manual.html">官方手册</a>。</p>

## 从 CSV 的 36 维，到 g_t 的 640 维

这里的 <code>g_t</code> 是时间 t 的 <strong>goal，即参考目标</strong>，不是 ground truth 的缩写。对动作跟踪分支，当前实现从参考轨迹提取关节目标，并将参考骨盆朝向转换到机器人当前骨盆坐标系中。

### 先看一个参考时刻的数据格式

| 内容 | CSV 单帧姿态 | 策略目标单帧 |
| --- | --- | --- |
| 根部世界位置 | 3 | 不放入 |
| 根部朝向 | 四元数 4 | 相对朝向 rot6d **6** |
| 关节角 | 29 | **29** |
| 关节角速度 | 无 | **29** |
| **合计** | **36** | **64** |

<div class="paper-flow">
<p><strong>CSV 单帧 36 维 → 目标单帧内容 64 维 → 取 10 个参考时刻 → g_t 共 640 维</strong></p>
</div>

<strong>为什么增加速度？</strong>同样弯曲的膝盖，可能正在继续弯，也可能正在伸直。关节角描述姿势，关节角速度补充运动方向与快慢。

<strong>为什么朝向从 4 变 6？</strong>四元数与 rot6d 是同一个三维旋转的不同编码。rot6d 保留旋转矩阵前两列，第三列可通过叉乘恢复；它不是 6 个角度，也不是新增 6 个自由度。更关键的是，这里使用<strong>参考朝向相对于机器人当前朝向</strong>的旋转，而不是直接把参考世界朝向换一种格式。

<aside class="paper-question">
<p class="paper-callout-title">我的疑问：g_t 能完全提前从 CSV 算好吗？</p>
<p>关节参考窗口可以从轨迹中取出，但<strong>相对骨盆朝向还取决于机器人当前朝向</strong>。同一段参考动作，机器人当前转向不同，构造出的相对朝向也不同。因此，g_t 不只是读一行固定 CSV。</p>
</aside>

### 再看 10 个参考时刻如何拼接

当前代码取 <code>t, t+5, t+10, …, t+45</code>，包含当前时刻；在 50 Hz 下每隔 0.1 秒取一个，最远看到 0.9 秒后。接近片段末尾时索引截到最后一帧，不跨到下一段动作。

| g_t 的组成 | 计算 | 维度 |
| --- | --- | ---: |
| 10 个时刻的关节角与关节角速度 | 10 × (29 + 29) | 580 |
| 10 个时刻的相对骨盆朝向 | 10 × 6 | 60 |
| **总计** | | **640** |

实际代码先按时间拼接关节角和关节角速度，再附上全部相对朝向，不是直接把十个 64 维块逐一串接：

```text
g_t = [
  q_ref(t)[29],     dq_ref(t)[29],
  q_ref(t+5)[29],   dq_ref(t+5)[29],
  …
  q_ref(t+45)[29],  dq_ref(t+45)[29],
  rel_ori(t)[6], rel_ori(t+5)[6], …, rel_ori(t+45)[6]
]
shape: [B, 640]，B 是并行样本数
```

世界模型环境还构造带有 30 维相对根部位置的 <code>wm_goal</code>，共 670 维；这里讨论的 <code>g_t</code> 维度明确指<strong>送入 actor 的 motion goal</strong>。完整状态、完整参考和 actor 输入不必完全相同。

数据格式依据当前官方 <a href="https://github.com/HybridRobotics/mjlab_research/blob/main/src/mjlab/scripts/csv_to_npz.py">CSV 转换脚本</a>与 <a href="https://github.com/HybridRobotics/supermimic/blob/main/src/supermimic/representations.py">目标构造代码</a>核对。

## 三个关键变量：g_t、o_t 与 a_t

<div class="paper-grid">
<div class="paper-card"><p><strong>g_t：希望怎么运动</strong></p><p>来自参考动作，包含关节角、关节角速度和相对骨盆朝向。它描述目标，不描述机器人实际执行到哪里。</p></div>
<div class="paper-card"><p><strong>o_t：当前自身情况</strong></p><p>来自仿真状态或真实传感器的本体感知，以及程序保存的上一动作。它是策略能获取的反馈，不是图像。</p></div>
</div>

o_t 的单帧格式如下，顺序按当前官方配置列出：

| 观测字段 | 维度 | 表达什么 |
| --- | ---: | --- |
| 身体坐标系下的重力方向 | 3 | 身体当前向哪边倾斜；不能单独确定水平转向 |
| 基座角速度 | 3 | 身体绕三个轴转动得多快 |
| 相对默认姿态的关节角 | 29 | 当前关节位置减去默认位置 |
| 关节角速度 | 29 | 当前各关节转动速度 |
| 上一步控制指令 | 29 | 程序记录的 a_(t−1) |
| **合计** | **93** | 策略使用最近 10 帧，即 [B, 10, 93] |

在图 2 第一阶段，前四项从仿真状态提取，并加入模拟传感器噪声；第三阶段从模型预测状态提取，同样重加观测噪声；真实部署时则由实际传感器和控制程序提供。<strong>观测 o_t 是从状态 s_t 中构造的可用反馈，不等于完整状态本身。</strong>

策略结合观测与目标，输出 <strong>a_t：29 维归一化关节控制指令</strong>。经过逐关节缩放与默认角度偏移，它成为 PD 控制器的设定角：

```text
q_sp = q_default + action_scale × a_t
电机力矩 τ = Kp × (q_sp − q_actual) − Kd × dq_actual
```

<aside class="paper-question">
<p class="paper-callout-title">我的疑问：参考动作已经有关节角，为什么还需要策略？</p>
<p><strong>参考角度是希望身体实际达到的位置，PD 设定角是产生驱动力矩的控制设定。</strong>为了抵抗重力、应对接触和补偿动态误差，二者可以不同。策略学的是根据实际身体状态产生这些控制指令，而不是机械复制参考角度。</p>
<p>本文使用低 PD 增益，使设定角具有调节力矩的作用。但 a_t 仍是归一化指令，不能直接当作单位为 N·m 的真实力矩。</p>
</aside>

## 图 2：三个阶段交替训练

![SuperMimic 原论文图 2：从仿真采样，拟合世界模型，再通过冻结世界模型更新策略](/images/supermimic-reading-notes/fig2-training-loop.png)

<p class="paper-caption">原论文 Fig. 2，阅读版本 v3。黑色实线表示数据流，蓝色虚线表示梯度；雪花表示参数固定，火焰表示参数更新。原图保留其配色。</p>

### 第一阶段：在 MuJoCo 中收集动作与后果

图中的 Sim 就是物理仿真器，本文使用 <strong>MuJoCo Warp</strong>。当前策略根据 o_t 与 g_t 输出动作，加上动作噪声后执行。MuJoCo 计算下一状态、奖励和终止等信息，记录进固定大小的经验池；新数据逐渐替换最旧数据。

```text
当前仿真状态 s_t + 实际执行动作 (a_t + ε_t) + 仿真参数 ξ
                              ↓ MuJoCo Warp
                         下一状态 s_(t+1)
                              ↓
                          Replay buffer
```

ξ 包含摩擦、关节标定偏移和躯干质心偏移等随机化参数。动作噪声 ε_t 帮助模型见到更丰富的控制后果；它与观测上的传感器噪声不是一回事。

<strong>此时策略参数固定，主要工作是收集数据。</strong>仿真结果是世界模型的监督答案，但“正确”指符合仿真器的物理计算，不保证与真实世界完全一致。

### 第二阶段：连续预测 8 步，对照答案拟合模型

从经验池抽取一批连续 8 步片段。每段以记录状态 s_0 为起点，之后使用模型自己的预测状态递归前进，动作则使用日志中记录的实际执行动作。

```text
模型：s_0 → ŝ_1 → ŝ_2 → … → ŝ_8
             ↕      ↕            ↕
答案：      s_1    s_2    …     s_8
```

<strong>不是只比较最后一步。</strong>各步预测误差汇总成训练损失，再对一批片段反向传播、更新世界模型参数 ω。8 步是每道预测题的长度，不是 MuJoCo 每运行 8 步就必须更新一次。在 50 Hz 下，这段窗口覆盖 0.16 秒。

论文的通用损失还列出奖励、无噪观测和终止的监督项；对于解析计算的 head，不需要相应学习损失。当前官方跟踪实现直接根据预测身体状态与参考动作计算奖励，并把预设终止阈值平滑成软终止值。<strong>世界模型主要学习身体如何变化，评价标准仍由研究者定义。</strong>

### 第三阶段：在模型里展开 32 步，更新策略

从经验池取一个起点与对应 ξ，让策略与固定的世界模型闭环运行。<strong>这次动作由当前策略现场生成，不再使用日志动作。</strong>

<div class="paper-flow">
<p>模型状态 → 构造带噪观测 → 策略结合参考目标产生动作</p>
<p>动作 → 世界模型 → 下一状态与奖励 → 继续下一步</p>
<p><strong>展开 32 步 → 累计奖励 + critic 估计的窗口外价值 → 更新策略</strong></p>
</div>

32 步约为 0.64 秒。critic 是一个价值网络，估计当前状态继续按策略运动后的未来累计收益；因此策略不只追求这 0.64 秒内的跟踪效果，还考虑窗口之后的平衡与恢复。

这一阶段通过回报对动作、预测状态的依赖反向传播，更新策略 θ；critic 也根据想象轨迹训练。<strong>世界模型参数 ω 固定，但梯度仍能穿过模型传回策略。</strong>冻结权重不是切断整个模型输出的计算图。

训练随后回到第一阶段，让新策略去 MuJoCo 采样，持续纠正模型并扩展数据覆盖。这不是训练完模型就永久封存仿真器。

<aside class="paper-note">
<p class="paper-callout-title">当前理解与下一步阅读</p>
<p>图 2 需要分清两件事：第二阶段让世界模型的预测更接近 MuJoCo；第三阶段让策略在模型里获得更高回报。接下来补充策略的 motion encoder、32 维 latent 与 decoder，再阅读模型误差、rollout 吞吐量和 PPO-WM 消融，检验两种效率收益各自的证据。</p>
</aside>

## 资料出处

- Qiayuan Liao 等，<a href="https://arxiv.org/abs/2610.28480v3">SuperMimic: Scaling Humanoid Whole-Body Control with One Differentiable World Model</a>，arXiv v3，2026-11-19。本文主线依据 §1、§3 与 Appendix A–D。
- <a href="https://supermimic.github.io/">作者项目页</a>与<a href="https://github.com/HybridRobotics/supermimic">官方代码仓库</a>。代码相关说明核对于 2026-11-27，未运行机器人训练或复现实验。
- <a href="https://huggingface.co/datasets/bones-studio/seed">BONES-SEED 官方数据集说明</a>：G1 重定向数据来源与发布格式。
- <a href="https://github.com/HybridRobotics/mjlab_research/blob/main/src/mjlab/scripts/csv_to_npz.py">CSV 转换脚本</a>、<a href="https://github.com/HybridRobotics/supermimic/blob/main/src/supermimic/representations.py">目标拼接</a>、<a href="https://github.com/HybridRobotics/supermimic/blob/main/src/supermimic/tasks/env_cfgs.py">观测配置</a>、<a href="https://github.com/HybridRobotics/supermimic/blob/main/src/supermimic/envs/world_model_env.py">想象环境与软终止</a>。
