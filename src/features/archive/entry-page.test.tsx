import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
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
  it("点页头＋进录入，四类页签齐全且默认娱乐选中", async () => {
    await seed();
    const user = userEvent.setup();
    renderArchive();

    await user.click(await screen.findByRole("button", { name: "记一笔" }));
    const dialog = await screen.findByRole("dialog", { name: "记一笔 ✨" });
    const tabs = screen.getAllByRole("tab");
    expect(tabs.map((tab) => tab.textContent)).toEqual([
      "🎬 娱乐",
      "📖 书籍",
      "🧠 知识",
      "✈️ 旅行",
    ]);
    expect(tabs[0]).toHaveAttribute("aria-selected", "true");
    expect(dialog.querySelector(".form .save-btn")).not.toBeNull();
  });

  it("切到知识态显示名称、领域、作者、内容类型、平台与评分", async () => {
    await seed();
    const user = userEvent.setup();
    renderArchive();

    await user.click(await screen.findByRole("button", { name: "记一笔" }));
    await user.click(await screen.findByRole("tab", { name: "🧠 知识" }));

    expect(await screen.findByLabelText("名称 🧠")).toBeInTheDocument();
    expect(screen.getByLabelText("领域 🏷️")).toBeInTheDocument();
    expect(screen.getByLabelText("作者 ✍️")).toHaveValue("");
    expect(screen.getByLabelText("内容类型 📚")).toHaveValue("");
    expect(screen.getByLabelText("平台 📺")).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "评分 ⭐" })).toBeInTheDocument();
    expect(screen.queryByLabelText("学习时长 ⏱️")).not.toBeInTheDocument();

    await user.type(screen.getByLabelText("作者 ✍️"), "临时作者");
    await user.click(screen.getByRole("tab", { name: "🎬 娱乐" }));
    await user.click(screen.getByRole("tab", { name: "🧠 知识" }));
    expect(screen.getByLabelText("作者 ✍️")).toHaveValue("");
    expect(screen.getByLabelText("作者 ✍️")).toHaveAttribute("type", "text");
  });

  it("旅行支持多景点、多酒店、日期区间与半星，并自动建立城市景点档案", async () => {
    await seed();
    const user = userEvent.setup();
    renderArchive();

    await user.click(await screen.findByRole("button", { name: "记一笔" }));
    await user.click(await screen.findByRole("tab", { name: "✈️ 旅行" }));
    const entry = await screen.findByRole("dialog", { name: "记一笔 ✨" });

    expect(within(entry).queryByRole("group", { name: "到访类型" })).not.toBeInTheDocument();
    await user.type(within(entry).getByLabelText("城市 🏙️"), "杭州");
    await user.type(within(entry).getByRole("combobox", { name: "景点 1" }), "西湖");
    await user.click(within(entry).getByRole("button", { name: "＋ 添加景点" }));
    await user.type(within(entry).getByRole("combobox", { name: "景点 2" }), "灵隐寺");
    await user.type(within(entry).getByRole("textbox", { name: "酒店 1" }), "湖畔酒店");
    await user.click(within(entry).getByRole("button", { name: "＋ 添加酒店" }));
    await user.type(within(entry).getByRole("textbox", { name: "酒店 2" }), "山间民宿");
    fireEvent.change(within(entry).getByLabelText("开始日期 📅"), {
      target: { value: "2026-12-01" },
    });
    fireEvent.change(within(entry).getByLabelText("结束日期 📅"), {
      target: { value: "2026-12-03" },
    });
    await user.click(within(entry).getByRole("button", { name: "4.5 星" }));
    await user.type(within(entry).getByLabelText("停车 🅿️"), "酒店地下车库，住客免费");
    const companionInput = within(entry).getByRole("textbox", { name: "同行人 👥" });
    expect(companionInput).toHaveValue("");
    await user.type(companionInput, "爸爸、妈妈、乐乐一家");
    await user.type(within(entry).getByLabelText("一句话点评 💬"), "湖光山色，值得再来");
    expect(within(entry).getByText("图片 🖼️")).toBeInTheDocument();
    await user.click(within(entry).getByRole("button", { name: "记好啦 ✨" }));

    await screen.findByRole("status", { name: "✓ 记好啦！这一刻已收藏 ✨" });
    const repo = createRepositories(db);
    const city = (await repo.cities.getAll()).find((item) => item.name === "杭州");
    const trip = (await repo.travelRecords.getAll()).find(
      (item) => item.name === "杭州之旅",
    );
    expect(city).toBeDefined();
    expect(trip).toMatchObject({
      startDate: "2026-12-01",
      endDate: "2026-12-03",
      rating: 4.5,
      hotelNames: ["湖畔酒店", "山间民宿"],
      parking: "酒店地下车库，住客免费",
      companionText: "爸爸、妈妈、乐乐一家",
      companionIds: [],
      review: "湖光山色，值得再来",
    });
    const places = (await repo.places.getAll()).filter(
      (item) => item.cityId === city?.id,
    );
    expect(places.map((item) => item.name)).toEqual(
      expect.arrayContaining(["西湖", "灵隐寺"]),
    );
    const visits = (await repo.travelVisits.getAll()).filter(
      (item) => item.travelId === trip?.id,
    );
    expect(visits).toHaveLength(3);
  });

  it("娱乐列表的＋分别进入屏 7 与书籍录入", async () => {
    await seed();
    const user = userEvent.setup();
    renderArchive();

    await user.click(await screen.findByRole("button", { name: "娱乐" }));
    await user.click(await screen.findByRole("button", { name: "新增娱乐记录" }));
    expect(screen.getByRole("tab", { name: "🎬 娱乐" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await user.click(screen.getByRole("button", { name: "关闭" }));
    await user.click(screen.getByRole("button", { name: "返回档案" }));

    await user.click(screen.getByRole("button", { name: "阅读" }));
    await user.click(await screen.findByRole("button", { name: "新增阅读记录" }));
    expect(screen.getByRole("tab", { name: "📖 书籍" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByLabelText("书名 📖")).toBeInTheDocument();
  });
});

describe("屏 45 / 47 · 关联作品与保存反馈", () => {
  it("点关联作品进屏 45，选已有作品后回填并返回录入表单", async () => {
    await seed();
    const user = userEvent.setup();
    renderArchive();

    await user.click(await screen.findByRole("button", { name: "记一笔" }));
    await user.click(
      screen.getByRole("button", { name: /从已有作品中选择/ }),
    );
    const picker = await screen.findByRole("dialog", { name: "关联作品" });
    expect(picker.querySelector(".picker-rows")).not.toBeNull();
    expect(within(picker).getByText(/作品与行为分离/)).toBeInTheDocument();

    await user.click(within(picker).getByRole("button", { name: /星际穿越/ }));
    // 回填后回到录入表单，名称输入框显示已选作品名
    await waitFor(() =>
      expect(screen.getByLabelText("名称 🎬")).toHaveValue("星际穿越"),
    );
  });

  it("屏 45：新建同名作品先确认，确认后建档并回填录入表单", async () => {
    const { work } = await seed();
    const user = userEvent.setup();
    renderArchive();

    await user.click(await screen.findByRole("button", { name: "记一笔" }));
    await user.click(screen.getByRole("button", { name: /从已有作品中选择/ }));
    const picker = await screen.findByRole("dialog", { name: "关联作品" });
    await user.type(within(picker).getByRole("textbox", { name: "搜索作品名" }), work.name);
    await user.click(
      within(picker).getByRole("button", { name: `＋ 新建「${work.name}」` }),
    );

    const alert = await screen.findByRole("alertdialog", { name: /已存在同名作品/ });
    expect(alert).toBeInTheDocument();
    await user.click(within(alert).getByRole("button", { name: "仍要新增" }));

    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "关联作品" })).not.toBeInTheDocument(),
    );
    expect(screen.getByLabelText("名称 🎬")).toHaveValue("星际穿越");
    const repo = createRepositories(db);
    expect((await repo.mediaWorks.getAll()).filter((item) => item.name === work.name)).toHaveLength(2);
  });

  it("书籍可填写类型、作者、评分与点评，并保存到作品与记录", async () => {
    await seed();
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
    await user.click(screen.getByRole("button", { name: /从已有书中选择/ }));
    const picker = await screen.findByRole("dialog", { name: "关联作品" });
    await user.click(within(picker).getByRole("button", { name: /深度学习/ }));

    const entry = await screen.findByRole("dialog", { name: "记一笔 ✨" });
    expect(within(entry).getByText("图片 🖼️")).toBeInTheDocument();
    await user.type(within(entry).getByLabelText("类型 🏷️"), "科普");
    await user.type(
      within(entry).getByLabelText("作者 ✍️"),
      "Ian Goodfellow",
    );
    await user.click(within(entry).getByRole("button", { name: "4.5 星" }));
    await user.type(
      within(entry).getByLabelText("一句话点评 💬"),
      "从公式到直觉",
    );
    await user.click(screen.getByRole("button", { name: "记好啦 ✨" }));

    await screen.findByRole("status", { name: "✓ 记好啦！这一刻已收藏 ✨" });
    const savedBook = await repo.mediaWorks.getById(book.id);
    expect(savedBook).toMatchObject({
      genre: "科普",
      authorOrDirector: "Ian Goodfellow",
    });
    const activity = (await repo.mediaActivities.getAll()).find(
      (item) => item.workId === book.id,
    );
    expect(activity).toMatchObject({ rating: 4.5, review: "从公式到直觉" });
  });

  it("娱乐可直填名称、选类型并打半星，保存时自动建档", async () => {
    await seed();
    const user = userEvent.setup();
    renderArchive();

    await user.click(await screen.findByRole("button", { name: "记一笔" }));
    const entry = await screen.findByRole("dialog", { name: "记一笔 ✨" });
    await user.type(within(entry).getByLabelText("名称 🎬"), "沙丘");
    await user.selectOptions(within(entry).getByLabelText("类型 🎞️"), "documentary");
    await user.click(within(entry).getByRole("button", { name: "4.5 星" }));
    await user.type(
      screen.getByRole("textbox", { name: "一句话点评 💬" }),
      "画面很震撼",
    );
    await user.click(screen.getByRole("button", { name: "记好啦 ✨" }));

    await screen.findByRole("status", { name: "✓ 记好啦！这一刻已收藏 ✨" });
    const repo = createRepositories(db);
    const created = (await repo.mediaWorks.getAll()).find(
      (item) => item.name === "沙丘",
    );
    expect(created?.type).toBe("documentary");
    const activity = (await repo.mediaActivities.getAll()).find(
      (item) => item.workId === created?.id,
    );
    expect(activity).toMatchObject({ rating: 4.5, review: "画面很震撼" });
  });

  it("屏 47：保存成功后替换为反馈层，1.8 秒内不再显示录入表单", async () => {
    await seed();
    const user = userEvent.setup();
    renderArchive();

    await user.click(await screen.findByRole("button", { name: "记一笔" }));
    await user.click(await screen.findByRole("tab", { name: "🧠 知识" }));
    await user.type(await screen.findByLabelText("名称 🧠"), "具身智能笔记");
    await user.type(screen.getByLabelText("作者 ✍️"), "测试作者");
    await user.selectOptions(screen.getByLabelText("内容类型 📚"), "video");
    await user.click(screen.getByRole("button", { name: "记好啦 ✨" }));

    expect(await screen.findByRole("status", { name: "✓ 记好啦！这一刻已收藏 ✨" })).toBeInTheDocument();
    expect(screen.queryByRole("dialog", { name: "记一笔 ✨" })).not.toBeInTheDocument();
    expect(screen.getByText("记好啦！")).toBeVisible();
    expect(document.querySelector(".saved-progress")).not.toBeNull();
    const saved = (await createRepositories(db).knowledgeRecords.getAll()).find(
      (record) => record.title === "具身智能笔记",
    );
    expect(saved?.author).toBe("测试作者");
    expect(saved?.resourceType).toBe("video");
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
