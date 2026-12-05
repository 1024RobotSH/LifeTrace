import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import userEvent from "@testing-library/user-event";
import { db } from "../../db/database";
import { createRepositories } from "../../db/repositories";
import AnnualGoalsPage from "./AnnualGoalsPage";

/** I-05 年度域行为守卫：屏 4 → 22 / 23 / 24 → 删除确认的栈式闭环 */

beforeEach(() => {
  window.history.replaceState(null, "", "/");
});

afterEach(async () => {
  db.close();
  await db.delete();
});

async function seed() {
  await db.open();
  const repos = createRepositories(db);
  await repos.annualGoals.create({
    name: "看 30 部电影",
    year: 2026,
    goalType: "quantity",
    targetValue: 30,
    unit: "部",
    weight: 1,
    dataSource: "manual",
    currentValue: 23,
    dataFilter: { dataTypes: [], filters: {} },
    status: "in-progress",
  });
  return repos;
}

describe("I-05 · 屏 4 / 22 / 23 / 24 行为闭环", () => {
  it("屏 4：目标卡、整体进度、年度统计与报告入口齐全", async () => {
    await seed();
    render(
      <MemoryRouter>
        <AnnualGoalsPage />
      </MemoryRouter>,
    );

    expect(await screen.findByRole("heading", { name: "看 30 部电影" })).toBeInTheDocument();
    expect(screen.getAllByRole("progressbar")).toHaveLength(2);
    expect(screen.getByText("阅读与专业知识")).toBeInTheDocument();
    expect(screen.getByText("娱乐作品")).toBeInTheDocument();
    expect(screen.getByText("旅行足迹")).toBeInTheDocument();
    expect(screen.getByText("读完书籍 0 本")).toBeInTheDocument();
    expect(screen.getByText("景点 0 个 · 酒店 0 家")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: /专业知识来源分布/ })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: /娱乐作品类型分布/ })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: /旅行足迹分布/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "年度报告" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "新增目标" })).toBeInTheDocument();
  });

  it("屏 22：年份切换只改选中年份，跨年目标不混入", async () => {
    await seed();
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <AnnualGoalsPage />
      </MemoryRouter>,
    );
    await screen.findByRole("heading", { name: "看 30 部电影" });

    await user.click(screen.getByRole("button", { name: "切换年份" }));
    const picker = await screen.findByRole("dialog", { name: "选择年份" });
    expect(picker.querySelectorAll(".year-grid .y")).toHaveLength(4);
    expect(screen.getByText(/年度报告与目标进度按所选年份独立统计/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "2025 年" }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "选择年份" })).not.toBeInTheDocument(),
    );
    expect(screen.getByRole("button", { name: "切换年份" }).textContent).toContain("2025");
    expect(screen.queryByRole("heading", { name: "看 30 部电影" })).not.toBeInTheDocument();
    expect(await screen.findByText(/这一年还没有目标/)).toBeInTheDocument();
  });

  it("屏 23：新建目标保存后回屏 4，目标卡与进度同步出现", async () => {
    await db.open();
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <AnnualGoalsPage />
      </MemoryRouter>,
    );
    await screen.findByText(/还没有设定今年的目标/);

    await user.click(screen.getByRole("button", { name: "新增目标" }));
    const form = await screen.findByRole("dialog", { name: "年度目标表单" });
    expect(form.querySelector(".sheet-head")).not.toBeNull();
    await user.type(screen.getByRole("textbox", { name: "目标名称" }), "每周运动 3 次");
    await user.selectOptions(screen.getByRole("combobox", { name: "进度来源" }), "manual");
    await user.clear(screen.getByRole("spinbutton", { name: "目标值" }));
    await user.type(screen.getByRole("spinbutton", { name: "目标值" }), "3");
    await user.click(screen.getByRole("button", { name: "保存目标" }));

    expect(
      await screen.findByRole("heading", { name: "每周运动 3 次" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("dialog", { name: "年度目标表单" })).not.toBeInTheDocument();
  });

  it("金额目标使用元和手动累计，可创建副业收入目标", async () => {
    await db.open();
    const repos = createRepositories(db);
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <AnnualGoalsPage />
      </MemoryRouter>,
    );

    await user.click(await screen.findByRole("button", { name: "新增目标" }));
    expect(screen.getByRole("radio", { name: /数量 \/ 金额/ })).toBeChecked();
    expect(screen.queryByLabelText("行为状态")).not.toBeInTheDocument();
    await user.type(
      screen.getByRole("textbox", { name: "目标名称" }),
      "副业收入 50000 元",
    );
    const unit = screen.getByLabelText("单位");
    await user.clear(unit);
    await user.type(unit, "元");

    expect(screen.getByRole("combobox", { name: "进度来源" })).toHaveValue(
      "manual",
    );
    expect(screen.getByRole("option", { name: "自动" })).toBeDisabled();
    const target = screen.getByRole("spinbutton", {
      name: "年度目标金额（元）",
    });
    await user.clear(target);
    await user.type(target, "50000");
    const current = screen.getByRole("spinbutton", {
      name: "当前累计收入（元）",
    });
    await user.clear(current);
    await user.type(current, "8000");
    await user.click(screen.getByRole("button", { name: "保存目标" }));

    expect(
      await screen.findByRole("heading", { name: "副业收入 50000 元" }),
    ).toBeInTheDocument();
    expect(screen.getByText("8000 / 50000 元")).toBeInTheDocument();
    expect(await repos.annualGoals.getAll()).toHaveLength(1);
    expect((await repos.annualGoals.getAll())[0]).toMatchObject({
      goalType: "quantity",
      targetValue: 50000,
      unit: "元",
      dataSource: "manual",
      currentValue: 8000,
      dataFilter: { dataTypes: [], filters: {} },
    });
  });

  it("屏 24 → 23 → 删除确认：取消无副作用，确认后目标消失", async () => {
    const repos = await seed();
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <AnnualGoalsPage />
      </MemoryRouter>,
    );
    await user.click(await screen.findByRole("button", { name: "看 30 部电影" }));

    const detail = await screen.findByRole("dialog", { name: "目标详情" });
    expect(detail.querySelector(".goal-hero")).not.toBeNull();
    expect(screen.getByText("统计口径")).toBeInTheDocument();
    expect(screen.getByText("自动部分")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "编辑" }));
    await screen.findByRole("dialog", { name: "年度目标表单" });
    expect(
      screen.queryByRole("dialog", { name: "目标详情" }),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "删除这个目标" }));
    const dialog = await screen.findByRole("alertdialog", {
      name: "确定删除「看 30 部电影」吗？",
    });
    expect(dialog).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "再想想" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
    expect(screen.getByRole("dialog", { name: "年度目标表单" })).toBeInTheDocument();
    expect(await repos.annualGoals.getAll()).toHaveLength(1);

    await user.click(screen.getByRole("button", { name: "删除这个目标" }));
    await user.click(await screen.findByRole("button", { name: "确认删除" }));
    await waitFor(async () => {
      expect(await repos.annualGoals.getAll()).toHaveLength(0);
    });
    expect(screen.queryByRole("heading", { name: "看 30 部电影" })).not.toBeInTheDocument();
  });

  it("单个目标从不足 100% 到达成时触发庆祝，无需全部目标完成", async () => {
    const repos = await seed();
    await repos.annualGoals.create({
      name: "读完五本书",
      year: 2026,
      goalType: "quantity",
      targetValue: 5,
      unit: "本",
      weight: 1,
      dataSource: "manual",
      currentValue: 0,
      dataFilter: { dataTypes: [], filters: {} },
      status: "in-progress",
    });
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <AnnualGoalsPage />
      </MemoryRouter>,
    );

    await user.click(await screen.findByRole("button", { name: "看 30 部电影" }));
    expect(screen.queryByRole("dialog", { name: "目标达成" })).not.toBeInTheDocument();
    await user.click(await screen.findByRole("button", { name: "编辑" }));
    const current = await screen.findByRole("spinbutton", { name: "当前进度" });
    await user.clear(current);
    await user.type(current, "30");
    await user.click(screen.getByRole("button", { name: "保存目标" }));

    expect(
      await screen.findByRole("dialog", { name: "目标达成" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "年度整体进度" })).toHaveAttribute(
      "aria-valuenow",
      "50",
    );
  });
});
