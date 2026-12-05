import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import App from "./App";
import { db } from "./db/database";
import { createRepositories } from "./db/repositories";
import { LAST_BACKUP_SETTING_KEY } from "./features/backup/backup-service";
import {
  defaultPreferences,
  saveReminderPreferences,
} from "./features/profile/profile-data";
import { formatLocalDate } from "./utils/date";
import { formatMonthDay } from "./features/cadence/cadence-view";

afterEach(async () => {
  db.close();
  await db.delete();
});

describe("Phase 0 application shell", () => {
  it("renders the five primary navigation tabs", () => {
    render(
      <MemoryRouter>
        <App />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole("navigation", { name: "主导航" }),
    ).toBeInTheDocument();
    const navigation = screen.getByRole("navigation", { name: "主导航" });
    expect(
      within(navigation).getByRole("link", { name: "总览" }),
    ).toBeInTheDocument();
    expect(
      within(navigation).getByRole("link", { name: "档案" }),
    ).toBeInTheDocument();
    expect(
      within(navigation).getByRole("link", { name: "事件" }),
    ).toBeInTheDocument();
    expect(
      within(navigation).getByRole("link", { name: "年度" }),
    ).toBeInTheDocument();
    expect(
      within(navigation).getByRole("link", { name: "我的" }),
    ).toBeInTheDocument();
  });

  it("uses the centralized profile emoji label", () => {
    render(
      <MemoryRouter>
        <App />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole("navigation", { name: "主导航" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "我的" })).toHaveAttribute(
      "href",
      "/profile",
    );
  });

  it("shows a recent local knowledge record on the dashboard", async () => {
    await db.open();
    const repositories = createRepositories(db);
    const record = await repositories.knowledgeRecords.create({
      title: "近期学习记录",
      studyDate: formatLocalDate(),
      status: "in-progress",
      tagIds: [],
      attachmentIds: [],
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <App />
      </MemoryRouter>,
    );

    const recentRecord = await screen.findByText("近期学习记录");
    const recentLink = recentRecord.closest("a");
    expect(recentLink).toHaveTextContent("今天 · 阅读");
    expect(recentLink).toHaveAttribute(
      "href",
      `/archive?tab=knowledge&record=${record.id}`,
    );
    await user.click(
      screen.getByRole("link", { name: "查看近期学习记录详情" }),
    );
    expect(
      await screen.findByRole("region", { name: "知识详情" }),
    ).toBeInTheDocument();
  });

  it("deep-links dashboard shortcuts to archive categories", async () => {
    await db.open();
    render(
      <MemoryRouter>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole("heading", { name: "快捷记录" }),
    ).toBeInTheDocument();
    const shortcuts = document.querySelector(".home-shortcuts") as HTMLElement;
    expect(within(shortcuts).getByRole("link", { name: /娱乐/ })).toHaveAttribute(
      "href",
      "/archive?tab=media",
    );
    expect(within(shortcuts).getByRole("link", { name: /知识/ })).toHaveAttribute(
      "href",
      "/archive?tab=knowledge",
    );
    expect(within(shortcuts).getByRole("link", { name: /旅行/ })).toHaveAttribute(
      "href",
      "/archive?tab=travel",
    );
  });

  it("uses the configured backup reminder interval on the dashboard", async () => {
    await db.open();
    const repositories = createRepositories(db);
    await repositories.appSettings.create({
      key: LAST_BACKUP_SETTING_KEY,
      value: Date.now() - 20 * 24 * 60 * 60 * 1000,
    });
    await saveReminderPreferences({
      ...defaultPreferences(),
      backupIntervalDays: 7,
    });

    render(
      <MemoryRouter>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByText(/已经一段时间没有备份啦/),
    ).toBeInTheDocument();
  });

  it("opens the archive overlays and profile domain settings", async () => {
    await db.open();
    const repositories = createRepositories(db);
    await repositories.mediaWorks.create({
      name: "UI progress book",
      type: "book",
      tagIds: [],
    });
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/archive"]}>
        <App />
      </MemoryRouter>,
    );

    await user.click(
      await screen.findByRole("button", { name: "娱乐" }),
    );
    await user.click(
      await screen.findByRole("button", { name: "新增娱乐记录" }),
    );
    await user.click(screen.getByRole("tab", { name: "📖 书籍" }));
    await user.click(
      screen.getByRole("button", { name: /从已有书中选择/ }),
    );
    const picker = await screen.findByRole("dialog", { name: "关联作品" });
    await user.click(
      within(picker).getByRole("button", { name: /UI progress book/ }),
    );
    await user.click(screen.getByRole("button", { name: "记好啦 ✨" }));
    await screen.findByRole("status", { name: "✓ 记好啦！这一刻已收藏 ✨" });
    expect((await repositories.mediaActivities.getAll())[0]?.status).toBe(
      "completed",
    );
    const archiveBack = await screen.findByRole(
      "button",
      { name: "返回档案" },
      { timeout: 3000 },
    );
    await user.click(archiveBack);
    await user.click(screen.getByRole("button", { name: "阅读" }));
    expect(screen.getByRole("link", { name: "我的设置" })).toHaveAttribute(
      "href",
      "/profile",
    );
    await user.click(screen.getByRole("button", { name: "返回档案" }));
    await user.click(screen.getByRole("button", { name: "旅行足迹" }));
    expect(
      screen.queryByText("管理可复用的城市、景点和同行人"),
    ).not.toBeInTheDocument();
    expect(screen.queryByText(/旅程记录与编辑/)).not.toBeInTheDocument();
    await user.click(screen.getByRole("link", { name: "我的" }));
    expect(
      await screen.findByRole("region", { name: "个人记录概览" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "数据管理" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "系统配置" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /领域词表/ }));
    expect(
      await screen.findByRole("heading", { name: "领域词表 🏷️" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "返回我的" }));
    await user.click(screen.getByRole("button", { name: /数据备份/ }));
    expect(
      await screen.findByRole("button", { name: "立即备份" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "返回我的" }));
    await user.click(screen.getByRole("button", { name: /数据恢复/ }));
    expect(
      await screen.findByRole("button", { name: "选择 ZIP 恢复" }),
    ).toBeInTheDocument();
  });

  it("creates an independent event and an annual goal through the Phase 3 pages", async () => {
    await db.open();
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/cadence"]}>
        <App />
      </MemoryRouter>,
    );

    await user.click(
      await screen.findByRole("button", { name: "新建独立事件" }),
    );
    await user.type(
      screen.getByRole("textbox", { name: "事件名称" }),
      "年度体检",
    );
    await user.click(screen.getByRole("button", { name: /保存事件/ }));
    await user.click(await screen.findByRole("button", { name: "年度体检" }));
    await user.click(await screen.findByRole("button", { name: "＋ 补记" }));
    await user.click(screen.getByRole("button", { name: "保存" }));
    expect(await screen.findByText("发生记录已记下。")).toBeInTheDocument();

    expect(
      screen.queryByRole("button", { name: /今天完成/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "完成统计" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("link", { name: "年度" }));
    await user.click(await screen.findByRole("button", { name: "新增目标" }));
    await user.type(
      screen.getByRole("textbox", { name: "目标名称" }),
      "看完十部电影",
    );
    await user.selectOptions(
      screen.getByRole("combobox", { name: "进度来源" }),
      "manual",
    );
    await user.clear(screen.getByRole("spinbutton", { name: "目标值" }));
    await user.type(screen.getByRole("spinbutton", { name: "目标值" }), "10");
    await user.click(screen.getByRole("button", { name: "保存目标" }));
    expect(
      await screen.findByRole("heading", { name: "看完十部电影" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("progressbar")).toHaveLength(2);

    await user.click(screen.getByRole("link", { name: "总览" }));
    expect(
      await screen.findByText(/已经一段时间没有备份啦/),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("button", { name: "今天已完成" }),
    ).toBeDisabled();
    // 详情补记 1 次；总览当天不允许重复打卡。
    expect(await db.eventOccurrences.count()).toBe(1);
  });

  it("confirms a home completion, disables repeat taps, and undoes the exact occurrence", async () => {
    await db.open();
    const repos = createRepositories(db);
    await repos.eventDefinitions.create({
      name: "洗车",
      iconKey: "carWash",
      showOnHome: true,
      enabled: true,
      period: { unit: "days", value: 30 },
      reminderThresholdDays: 7,
    });
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/"]}>
        <App />
      </MemoryRouter>,
    );

    await user.click(await screen.findByRole("button", { name: "今天完成" }));
    const confirm = await screen.findByRole("alertdialog", {
      name: "确认完成「洗车」？",
    });
    expect(await repos.eventOccurrences.getAll()).toHaveLength(0);
    await user.click(within(confirm).getByRole("button", { name: "取消" }));

    await user.click(screen.getByRole("button", { name: "今天完成" }));
    await user.click(
      within(
        await screen.findByRole("alertdialog", { name: "确认完成「洗车」？" }),
      ).getByRole("button", { name: "确认完成" }),
    );
    expect(await screen.findByText("完成啦！🎉")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "太棒啦 ✨" }));

    const completed = await screen.findByRole("button", { name: "今天已完成" });
    expect(completed).toBeDisabled();
    const today = formatLocalDate();
    const due = new Date();
    due.setDate(due.getDate() + 30);
    expect(
      screen.getByText(`上次 ${formatMonthDay(today)} · 距今 0 天`),
    ).toBeInTheDocument();
    expect(
      screen.getByText(`下次 ${formatMonthDay(formatLocalDate(due))}`),
    ).toBeInTheDocument();
    expect(await repos.eventOccurrences.getAll()).toHaveLength(1);

    await user.click(await screen.findByRole("button", { name: "撤销" }));
    await waitFor(async () => {
      expect(await repos.eventOccurrences.getAll()).toHaveLength(0);
    });
    expect(
      await screen.findByRole("button", { name: "今天完成" }),
    ).toBeEnabled();
  });

  it("deletes an event through the G4 confirmation dialog with soft-deleted records", async () => {
    await db.open();
    const repos = createRepositories(db);
    const definition = await repos.eventDefinitions.create({
      name: "洗车",
      iconKey: "carWash",
      showOnHome: true,
      enabled: true,
    });
    await repos.eventOccurrences.create({
      eventDefinitionId: definition.id,
      occurrenceDate: formatLocalDate(),
      attachmentIds: [],
      companionIds: [],
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/cadence"]}>
        <App />
      </MemoryRouter>,
    );

    // 列表 → 详情 → 编辑 → 删除入口 → 屏 21 弹窗
    await user.click(await screen.findByRole("button", { name: "洗车" }));
    // 等待详情装载出 sub-header 编辑键（异步 getEventDetail）
    const editButton = await waitFor(() => {
      const button = document.querySelector<HTMLButtonElement>(".sub-header-act");
      if (!button) throw new Error("detail not loaded");
      return button;
    });
    await user.click(editButton);
    await user.click(
      await screen.findByRole("button", { name: /删除这个事件/ }),
    );

    expect(
      await screen.findByRole("alertdialog", {
        name: "确定删除「洗车」吗？",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/将一并删除该事件的 1 次历史记录/),
    ).toBeInTheDocument();

    // 取消：不产生副作用，弹窗关闭、定义与记录仍在
    await user.click(screen.getByRole("button", { name: "再想想" }));
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(await repos.eventDefinitions.getById(definition.id)).toBeTruthy();

    // 再次进入确认，点确认删除 → 定义与记录软删除、关栈回列表
    await user.click(screen.getByRole("button", { name: /删除这个事件/ }));
    await user.click(await screen.findByRole("button", { name: "确认删除" }));

    expect(
      await screen.findByText("事件及历史记录已移入回收站。"),
    ).toBeInTheDocument();
    // 软删除后 getById 过滤掉，须查原始表确认 deletedAt 落值
    expect(await repos.eventDefinitions.getById(definition.id)).toBeUndefined();
    const softDeleted = await db.eventDefinitions.get(definition.id);
    expect(softDeleted?.deletedAt).toEqual(expect.any(Number));
    expect(
      await repos.eventOccurrences.findBy("eventDefinitionId", definition.id),
    ).toHaveLength(0);
    const rawRecords = await db.eventOccurrences
      .where("eventDefinitionId")
      .equals(definition.id)
      .toArray();
    expect(rawRecords).toHaveLength(1);
    expect(rawRecords[0].deletedAt).toEqual(expect.any(Number));
    await waitFor(() =>
      expect(screen.queryByRole("button", { name: "洗车" })).not.toBeInTheDocument(),
    );
  });

  it("deletes a single occurrence through the same G4 dialog", async () => {
    await db.open();
    const repos = createRepositories(db);
    const definition = await repos.eventDefinitions.create({
      name: "倒垃圾",
      iconKey: "camping",
      showOnHome: true,
      enabled: true,
    });
    const occurrence = await repos.eventOccurrences.create({
      eventDefinitionId: definition.id,
      occurrenceDate: formatLocalDate(),
      notes: "周三",
      attachmentIds: [],
      companionIds: [],
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/cadence"]}>
        <App />
      </MemoryRouter>,
    );

    await user.click(await screen.findByRole("button", { name: "倒垃圾" }));
    await user.click(await screen.findByRole("button", { name: "删除" }));

    expect(
      await screen.findByRole("alertdialog", { name: "删除这条发生记录？" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "再想想" }));
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(await repos.eventOccurrences.getById(occurrence.id)).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "删除" }));
    await user.click(await screen.findByRole("button", { name: "确认删除" }));

    expect(
      await screen.findByText("发生记录已移入回收站。"),
    ).toBeInTheDocument();
    expect(await repos.eventOccurrences.getById(occurrence.id)).toBeUndefined();
    const softDeleted = await db.eventOccurrences.get(occurrence.id);
    expect(softDeleted?.deletedAt).toEqual(expect.any(Number));
    // 等详情 load() 完成再收尾，避免 afterEach 关闭 DB 后仍有异步读取
    await waitFor(() =>
      expect(screen.queryByText("周三")).not.toBeInTheDocument(),
    );
  });
});
