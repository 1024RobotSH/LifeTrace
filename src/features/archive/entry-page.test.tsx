import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import App from "../../App";
import { db } from "../../db/database";
import { createRepositories } from "../../db/repositories";

/**
 * I-06 录入域行为验收（jsdom）。
 * 覆盖：屏 7 四类切换 → 45 关联作品 → 46 记一次 → 47 保存反馈；
 *       屏 17 删除城市二次确认。像素与层级由 .screenshots/i06-after/ 的 CDP 采集负责。
 */

afterEach(async () => {
  db.close();
  await db.delete();
});

async function seed() {
  await db.open();
  const repo = createRepositories(db);
  const work = await repo.mediaWorks.create({
    name: "星际穿越",
    type: "movie",
    authorOrDirector: "诺兰",
    tagIds: [],
  });
  const city = await repo.cities.create({ name: "苏州", region: "江苏" });
  const trip = await repo.travelRecords.create({
    name: "江南行",
    startDate: "2026-11-18",
    endDate: "2026-11-21",
    scope: "out-of-town",
    companionIds: [],
    tagIds: [],
    attachmentIds: [],
  });
  await repo.travelVisits.create({
    visitType: "city",
    travelId: trip.id,
    cityId: city.id,
    visitDate: "2026-11-20",
    attachmentIds: [],
  });
  return { work, city };
}

function renderArchive() {
  return render(
    <MemoryRouter initialEntries={["/archive"]}>
      <App />
    </MemoryRouter>,
  );
}

describe("屏 7 / 42–44 · 四类录入覆盖层", () => {
  it("点页头＋进录入，四类页签齐全且默认影音选中", async () => {
    await seed();
    const user = userEvent.setup();
    renderArchive();

    await user.click(await screen.findByRole("button", { name: "记一笔" }));
    const dialog = await screen.findByRole("dialog", { name: "记一笔 ✨" });
    const tabs = screen.getAllByRole("tab");
    expect(tabs.map((tab) => tab.textContent)).toEqual([
      "🎬 影音",
      "📖 书籍",
      "🧠 知识",
      "✈️ 旅行",
    ]);
    expect(tabs[0]).toHaveAttribute("aria-selected", "true");
    expect(dialog.querySelector(".form .save-btn")).not.toBeNull();
  });

  it("切到知识态显示知识点标题与学习时长，且 tip 汇入年度目标", async () => {
    await seed();
    const user = userEvent.setup();
    renderArchive();

    await user.click(await screen.findByRole("button", { name: "记一笔" }));
    await user.click(await screen.findByRole("tab", { name: "🧠 知识" }));

    expect(await screen.findByLabelText("知识点标题")).toBeInTheDocument();
    expect(screen.getByLabelText("学习时长 ⏱️")).toBeInTheDocument();
    expect(screen.getByText(/自动汇入/)).toBeInTheDocument();
  });

  it("切到旅行态显示到访类型与同行人标签", async () => {
    await seed();
    const user = userEvent.setup();
    renderArchive();

    await user.click(await screen.findByRole("button", { name: "记一笔" }));
    await user.click(await screen.findByRole("tab", { name: "✈️ 旅行" }));

    expect(await screen.findByRole("group", { name: "到访类型" })).toBeInTheDocument();
    expect(screen.getByText("🏙️ 城市")).toBeInTheDocument();
    expect(screen.getByText("📍 景点")).toBeInTheDocument();
  });

  it("影音与知识列表的＋分别进入屏 7 与屏 43", async () => {
    await seed();
    const user = userEvent.setup();
    renderArchive();

    await user.click(await screen.findByRole("button", { name: "影音与阅读" }));
    await user.click(await screen.findByRole("button", { name: "新增观看行为" }));
    expect(screen.getByRole("tab", { name: "🎬 影音" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await user.click(screen.getByRole("button", { name: "关闭" }));
    await user.click(screen.getByRole("button", { name: "返回档案" }));

    await user.click(screen.getByRole("button", { name: "专业知识" }));
    await user.click(await screen.findByRole("button", { name: "新增学习记录" }));
    expect(screen.getByRole("tab", { name: "🧠 知识" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByLabelText("知识点标题")).toBeInTheDocument();
  });
});

describe("屏 45 / 47 · 关联作品与保存反馈", () => {
  it("点关联作品进屏 45，选已有作品后回填并返回录入表单", async () => {
    await seed();
    const user = userEvent.setup();
    renderArchive();

    await user.click(await screen.findByRole("button", { name: "记一笔" }));
    await user.click(
      screen.getByRole("button", { name: /搜索或新建作品/ }),
    );
    const picker = await screen.findByRole("dialog", { name: "关联作品" });
    expect(picker.querySelector(".picker-rows")).not.toBeNull();
    expect(within(picker).getByText(/作品与行为分离/)).toBeInTheDocument();

    await user.click(within(picker).getByRole("button", { name: /星际穿越/ }));
    // 回填后回到录入表单，关联作品按钮显示已选作品名
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: /🔍　星际穿越/ }),
      ).toBeInTheDocument(),
    );
  });

  it("屏 45：新建同名作品先确认，确认后建档并回填录入表单", async () => {
    const { work } = await seed();
    const user = userEvent.setup();
    renderArchive();

    await user.click(await screen.findByRole("button", { name: "记一笔" }));
    await user.click(screen.getByRole("button", { name: /搜索或新建作品/ }));
    const picker = await screen.findByRole("dialog", { name: "关联作品" });
    await user.type(within(picker).getByRole("textbox", { name: "搜索作品名" }), work.name);
    await user.click(within(picker).getByRole("button", { name: "＋ 新建同名作品" }));

    const alert = await screen.findByRole("alertdialog", { name: /已存在同名作品/ });
    expect(alert).toBeInTheDocument();
    await user.click(within(alert).getByRole("button", { name: "仍要新增" }));

    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "关联作品" })).not.toBeInTheDocument(),
    );
    expect(screen.getByRole("button", { name: /🔍　星际穿越/ })).toBeInTheDocument();
    const repo = createRepositories(db);
    expect((await repo.mediaWorks.getAll()).filter((item) => item.name === work.name)).toHaveLength(2);
  });

  it("书籍进度与更多字段会保存到行为和作品标签", async () => {
    const { work } = await seed();
    const repo = createRepositories(db);
    const book = await repo.mediaWorks.create({
      name: "深度学习",
      type: "book",
      tagIds: [],
    });
    const user = userEvent.setup();
    renderArchive();

    await user.click(await screen.findByRole("button", { name: "记一笔" }));
    await user.click(screen.getByRole("tab", { name: "📖 书籍" }));
    await user.click(screen.getByRole("button", { name: /搜索或新建作品/ }));
    const picker = await screen.findByRole("dialog", { name: "关联作品" });
    await user.click(within(picker).getByRole("button", { name: /深度学习/ }));

    const progress = screen.getByRole("textbox", { name: "阅读进度 📖" });
    await user.type(progress, "已读 20 / 共 200 页");
    expect(progress).toHaveValue("已读 20 / 共 200 页");
    await user.click(screen.getByRole("button", { name: /更多（花费时间、图片、标签）/ }));
    await user.type(screen.getByRole("spinbutton", { name: "花费时间（分钟）⏱️" }), "45");
    expect(screen.getByText("图片 🖼️")).toBeInTheDocument();
    await user.type(screen.getByRole("textbox", { name: "标签 🏷️" }), "技术，经典");
    await user.click(screen.getByRole("button", { name: "记好啦 ✨" }));

    await screen.findByText("✓ 记好啦！这一刻已收藏 ✨");
    const activity = (await repo.mediaActivities.getAll()).find(
      (item) => item.workId === book.id,
    );
    expect(activity).toMatchObject({
      progress: "已读 20 / 共 200 页",
      timeSpentMinutes: 45,
    });
    const savedBook = await repo.mediaWorks.getById(book.id);
    const tags = await repo.tags.getAll();
    expect(tags.map((tag) => tag.name)).toEqual(expect.arrayContaining(["技术", "经典"]));
    expect(savedBook?.tagIds).toHaveLength(2);
    expect((await repo.mediaWorks.getById(work.id))?.tagIds).toHaveLength(0);
  });

  it("屏 47：保存成功后替换为反馈层，1.8 秒内不再显示录入表单", async () => {
    await seed();
    const user = userEvent.setup();
    renderArchive();

    await user.click(await screen.findByRole("button", { name: "记一笔" }));
    await user.click(await screen.findByRole("tab", { name: "🧠 知识" }));
    await user.type(await screen.findByLabelText("知识点标题"), "具身智能笔记");
    await user.click(screen.getByRole("button", { name: "记好啦 ✨" }));

    expect(await screen.findByText("✓ 记好啦！这一刻已收藏 ✨")).toBeInTheDocument();
    expect(screen.queryByRole("dialog", { name: "记一笔 ✨" })).not.toBeInTheDocument();
  });
});

describe("屏 17 · 删除城市二次确认", () => {
  it("城市详情编辑态有删除入口，弹窗取消不产生副作用", async () => {
    await seed();
    const user = userEvent.setup();
    renderArchive();

    // 通过旅行足迹进入城市详情（按钮名为「苏州，到访 1 次」）
    await user.click(await screen.findByRole("button", { name: "旅行足迹" }));
    await user.click(await screen.findByRole("button", { name: /苏州，到访/ }));
    await user.click(await screen.findByRole("button", { name: "编辑" }));

    const del = await screen.findByRole("button", { name: /删除这座城市/ });
    await user.click(del);

    const alert = await screen.findByRole("alertdialog", { name: /确定删除「苏州」/ });
    expect(alert).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "再想想" }));

    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument(),
    );
  });
});
