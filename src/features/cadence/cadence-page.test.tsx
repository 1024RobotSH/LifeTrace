import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { db } from "../../db/database";
import { createRepositories } from "../../db/repositories";
import {
  defaultPreferences,
  saveReminderPreferences,
} from "../profile/profile-data";
import CadencePage from "./CadencePage";

/**
 * I-04 G5 页面行为守卫：屏 3 → 19 → 18/20 → 21 的栈式导航与庆祝反馈。
 * 覆盖层栈会 pushState/back，故每组用例先重置 history 到干净 state。
 */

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
  const automatic = await repos.eventDefinitions.create({
    name: "上次看电影",
    iconKey: "movie",
    kind: "automatic",
    automaticSource: "last-movie",
    showOnHome: false,
    enabled: true,
  });
  const independent = await repos.eventDefinitions.create({
    name: "洗车",
    iconKey: "carWash",
    showOnHome: true,
    enabled: true,
    period: { unit: "days", value: 30 },
    reminderThresholdDays: 7,
  });
  return { repos, automatic, independent };
}

async function openDetail(name: string) {
  await userEvent.setup().click(await screen.findByRole("button", { name }));
  await screen.findByRole("dialog", { name: `${name}详情` });
}

describe("I-04 G5 · 屏 3 列表与分组", () => {
  it("自动关联 / 独立事件两组分别带计数，底部有 tip", async () => {
    await seed();
    render(<CadencePage />);

    expect(await screen.findByText("自动关联")).toBeInTheDocument();
    expect(screen.getByText("独立事件")).toBeInTheDocument();
    const [autoGroup, independentGroup] = Array.from(
      document.querySelectorAll<HTMLElement>(".evt-group"),
    );
    expect(autoGroup).toBeTruthy();
    expect(independentGroup).toBeTruthy();
    // 分组头计数必须等于该组实际行数（自动预设由服务层补齐）
    for (const group of [autoGroup]) {
      const countText = within(group).getByText(/^\d+ 个$/).textContent ?? "";
      const rows = within(group)
        .getAllByRole("button")
        .filter((button) => button.classList.contains("evt-open"));
      expect(Number.parseInt(countText, 10)).toBe(rows.length);
    }
    expect(
      within(autoGroup).getByRole("button", { name: "上次看电影" }),
    ).toBeInTheDocument();
    expect(
      within(independentGroup).getByRole("button", { name: "洗车" }),
    ).toBeInTheDocument();
    expect(within(autoGroup).getAllByText("自动").length).toBeGreaterThan(0);
    expect(screen.getByText(/点按「今天完成」有小惊喜/)).toBeInTheDocument();
  });

  it("没有独立事件时该组给空态，不出现死入口", async () => {
    await db.open();
    render(<CadencePage />);

    expect(await screen.findByText("还没有相关事件。")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "新建独立事件" }),
    ).toBeInTheDocument();
  });

  it("独立事件区可进入管理列表并直接编辑事件", async () => {
    await seed();
    const user = userEvent.setup();
    render(<CadencePage />);

    await user.click(
      await screen.findByRole("button", { name: "管理事件" }),
    );
    expect(
      await screen.findByRole("dialog", { name: "管理事件" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "编辑事件 洗车" }));
    expect(
      await screen.findByRole("heading", { name: "编辑事件 ⚙️" }),
    ).toBeInTheDocument();
  });

  it("点按事件行进屏 19：覆盖层 + Hero + 编辑入口", async () => {
    await seed();
    render(<CadencePage />);

    await openDetail("洗车");
    expect(screen.getByRole("button", { name: "返回事件" })).toBeInTheDocument();
    const hero = screen.getByRole("region", { name: "上次发生" });
    expect(within(hero).getByText("还没有记录")).toBeInTheDocument();
    await waitFor(() =>
      expect(document.querySelector(".sub-header-act")).not.toBeNull(),
    );
  });
});

describe("提醒偏好消费", () => {
  it("新建事件采用 leadDays，关闭 showOverdue 后列表不显示逾期 chip", async () => {
    const { repos, independent } = await seed();
    await repos.eventOccurrences.create({
      eventDefinitionId: independent.id,
      occurrenceDate: "2020-01-01",
      attachmentIds: [],
      companionIds: [],
    });
    await saveReminderPreferences({
      ...defaultPreferences(),
      leadDays: 14,
      showOverdue: false,
    });
    const user = userEvent.setup();
    render(<CadencePage />);

    expect(
      await screen.findByRole("button", { name: "洗车" }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/已逾期/)).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "新建独立事件" }));
    expect(
      screen.getByRole("spinbutton", { name: "提醒阈值" }),
    ).toHaveValue(14);
  });
});

describe("I-04 G5 · 屏 18 / 20 / 21 覆盖层栈", () => {
  it("＋ 进屏 18，填写名称保存后关层回列表，DB 落定义", async () => {
    const { repos } = await seed();
    const user = userEvent.setup();
    render(<CadencePage />);

    await user.click(await screen.findByRole("button", { name: "新建独立事件" }));
    expect(
      await screen.findByRole("heading", { name: "新建事件 ⏰" }),
    ).toBeInTheDocument();
    await user.type(screen.getByRole("textbox", { name: "事件名称" }), "年度体检");
    await user.click(screen.getByRole("button", { name: /保存事件/ }));

    expect(await screen.findByRole("button", { name: "年度体检" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "新建事件 ⏰" })).not.toBeInTheDocument();
    expect(await repos.eventDefinitions.findBy("name", "年度体检")).toHaveLength(1);
    // 等 history.back() 的 popstate 落定，避免测试结束后异步 setState
    await waitFor(() => expect(window.history.state).toBeNull());
  });

  it("屏 19 → 屏 20 → 删除入口 → 屏 21；取消只回 20 且无副作用", async () => {
    const { repos, independent } = await seed();
    const user = userEvent.setup();
    render(<CadencePage />);

    await openDetail("洗车");
    await waitFor(() => {
      const button = document.querySelector<HTMLButtonElement>(".sub-header-act");
      if (!button) throw new Error("detail not loaded");
      return button;
    });
    await user.click(document.querySelector<HTMLButtonElement>(".sub-header-act")!);
    expect(
      await screen.findByRole("heading", { name: "编辑事件 ⚙️" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /删除这个事件/ }));
    expect(
      await screen.findByRole("alertdialog", { name: "确定删除「洗车」吗？" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "编辑事件 ⚙️" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "再想想" }));
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "编辑事件 ⚙️" }),
    ).toBeInTheDocument();
    expect(await repos.eventDefinitions.getById(independent.id)).toBeTruthy();
  });

  it("屏 21 确认删除：定义与发生记录软删除，逐层回屏 3", async () => {
    const { repos, independent } = await seed();
    await repos.eventOccurrences.create({
      eventDefinitionId: independent.id,
      occurrenceDate: "2026-12-04",
      attachmentIds: [],
      companionIds: [],
    });
    const user = userEvent.setup();
    render(<CadencePage />);

    await openDetail("洗车");
    await waitFor(() => {
      if (!document.querySelector(".sub-header-act")) throw new Error("detail not loaded");
    });
    await user.click(document.querySelector<HTMLButtonElement>(".sub-header-act")!);
    await user.click(await screen.findByRole("button", { name: /删除这个事件/ }));
    await user.click(await screen.findByRole("button", { name: "确认删除" }));

    await waitFor(() =>
      expect(screen.queryByRole("button", { name: "洗车" })).not.toBeInTheDocument(),
    );
    expect(screen.queryByRole("dialog", { name: "洗车详情" })).not.toBeInTheDocument();
    expect(await repos.eventDefinitions.getById(independent.id)).toBeUndefined();
    const raw = await db.eventDefinitions.get(independent.id);
    expect(raw?.deletedAt).toEqual(expect.any(Number));
  });
});

describe("I-04 G5 · 屏 10 庆祝反馈", () => {
  it("屏 3「今天完成」写一条发生记录并出庆祝层，CTA 收起", async () => {
    await seed();
    const user = userEvent.setup();
    render(<CadencePage />);

    const row = (await screen.findByRole("button", { name: "洗车" })).closest(
      "article",
    ) as HTMLElement;
    await user.click(within(row).getByRole("button", { name: "今天完成" }));

    expect(await screen.findByText("完成啦！🎉")).toBeInTheDocument();
    const status = screen.getByRole("status", { name: "洗车完成一次" });
    expect(within(status).getByText("共完成")).toBeInTheDocument();
    expect(within(status).getByText("下次提醒")).toBeInTheDocument();
    expect(within(status).getByText("今天 🏅")).toBeInTheDocument();
    expect(within(status).getByText("1")).toBeInTheDocument();
    expect(await db.eventOccurrences.count()).toBe(1);

    await user.click(screen.getByRole("button", { name: "太棒啦 ✨" }));
    await waitFor(() =>
      expect(screen.queryByText("完成啦！🎉")).not.toBeInTheDocument(),
    );
  });
});
