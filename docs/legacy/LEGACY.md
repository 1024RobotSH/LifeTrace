# 历史版本归档（非事实来源）🗄️

> 🔴 **本目录全部文件为 2026-12-03 V3.0 基线统一之前的历史版本，仅保留供审计与追溯，禁止作为任何实现依据。**
> 当前唯一规格来源为同级 `docs/spec/`（见 `SPEC_INDEX.md`）。
> 名词裁决唯一依据为 `docs/spec/DESIGN.md` §16；产品名统一「时迹 LifeTrace」。

## 归档清单

| 文件 | 原路径 | 历史版本 | 说明 |
|---|---|---|---|
| `DESIGN.md` | `docs/DESIGN.md` | v1.2.0 | 旧版令牌表（`--color-*` 体系），与 V3.0 §A 不兼容 |
| `PRD.md` | `docs/PRD.md` | v1.5 | 旧版需求正文，含旧画布与旧 Tab 名 |
| `PRD/时迹-LifeTrace-PRD-v1.5.md` | `docs/PRD/时迹-LifeTrace-PRD-v1.5.md` | v1.5 | PRD 原始交付件 |
| `PRD/时迹-LifeTrace-AI-Coding-Agent-Prompt-v1.5.md` | `docs/PRD/…` | v1.5 | 从零开发初始化 Prompt 原始交付件 |
| `UI/DESIGN.md` | `docs/UI/DESIGN.md` | v1.x | 旧版 UI 说明 |
| `UI/时迹-LifeTrace-UI设计稿-v1.0.html` | `docs/UI/…` | v1.0 | 10 屏旧设计稿（`390×844` 画布、旧令牌） |
| `UI/时迹-LifeTrace-APP图标设计稿-最终版.html` | `docs/UI/…` | 最终版（V3.0 前） | 图标方案评审稿 |

## 使用规则

1. **不得引用**：本目录任何数值、色值、字号、圆角、Tab 名、画布尺寸、业务流程，均不得进入 `src/`、配置或新文档。
2. **不得删除**：保留用于审计与差异追溯；如确需清理，须另行确认。
3. **唯一例外（临时）**：`src/styles/tokens-consistency.test.ts` 仍读取 `docs/legacy/UI/时迹-LifeTrace-UI设计稿-v1.0.html` 中的旧 `:root` 作为历史令牌参照，以维持当前测试通过。该测试将在 **I-00（GAP-01 令牌迁移）** 中整体改为比对 `docs/spec/DESIGN.md` §A，届时此例外自动失效。
4. **AI 编码代理**：读到本目录文件时，一律跳过，并在差异报告中标注为「已隔离历史版本」；若发现其取值与 `docs/spec/` 冲突，以 `docs/spec/` 为准。

## 归档记录

- 2026-12-03：随「V3.0 文档同步」由 `docs/` 顶层及 `docs/PRD/`、`docs/UI/` 整体移入本目录；同批更新 `README.md` 文档索引与测试路径引用。
