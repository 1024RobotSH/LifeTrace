import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import App from "../../App";
import { db } from "../../db/database";
import { createRepositories } from "../../db/repositories";

/**
 * I-03 档案域行为验收（jsdom）
 * 覆盖：屏 2 三卡 → 11 / 12 / 13 覆盖层 → 8 / 16 / 17 详情 → 14 / 15 / 48 搜索三态。
 * 只断言「能走通、状态不丢」，像素与层级由 `.screenshots/` 的 CDP 采集负责。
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
    year: 2014,
    tagIds: [],
  });
  await repo.mediaActivities.create({
    workId: work.id,
    status: "completed",
    completionDate: "2026-11-02",
    rating: 5,
    review: "时间不是障碍",
    attachmentIds: [],
  });

  await repo.knowledgeRecords.create({
    title: "间隔重复记忆法",
    domain: "学习方法",
    studyDate: "2026-11-10",
    durationMinutes: 90,
    status: "mastered",
    corePoints: "按遗忘曲线安排复习",
    tagIds: [],
    attachmentIds: [],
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

function renderArchive(entry = "/archive") {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <App />
    </MemoryRouter>,
  );
}

const searchEntry = () =>
  screen.getByRole("button", { name: /搜索作品、城市、知识点/ });

const searchInput = () =>
  screen.getByRole("textbox", { name: "搜索作品、城市或知识点" });

describe("屏 2 · 分类入口", () => {
  it("渲染三张分类卡与各自计数，最近记录按时间展示", async () => {
    await seed();
    renderArchive();

    const works = await screen.findByRole("button", { name: "娱乐" });
    const knowledge = screen.getByRole("button", { name: "阅读" });
    const travel = screen.getByRole("button", { name: "旅行足迹" });

    expect(works).toHaveTextContent("1 部");
    expect(knowledge).toHaveTextContent("1 条");
    expect(travel).toHaveTextContent("1 座城市");
    expect(searchEntry()).toBeInTheDocument();
    expect(document.querySelectorAll(".catgrid .cat-card.big")).toHaveLength(3);
    expect(screen.queryByRole("group", { name: "娱乐类型" })).not.toBeInTheDocument();

    const feed = document.querySelector(".feed");
    expect(feed?.querySelectorAll(".feed-row").length).toBe(3);
  });

  it("最近记录充足时展示最近5条", async () => {
    await seed();
    const repo = createRepositories(db);
    for (let index = 0; index < 5; index += 1) {
      await repo.knowledgeRecords.create({
        title: `补充知识 ${index + 1}`,
        status: "mastered",
        studyDate: `2026-12-0${index + 1}`,
        attachmentIds: [],
        tagIds: [],
      });
    }
    renderArchive();

    await screen.findByRole("button", { name: "娱乐" });
    expect(document.querySelectorAll(".feed .feed-row")).toHaveLength(5);
  });

  it("最近记录可按全部、娱乐、阅读、旅行筛选", async () => {
    await seed();
    const user = userEvent.setup();
    renderArchive();

    await screen.findByRole("button", { name: "娱乐" });
    const filter = screen.getByRole("button", { name: "记录类型筛选" });
    const feed = () => document.querySelector(".feed") as HTMLElement;
    expect(filter).toHaveTextContent("全部");
    expect(filter).toHaveAttribute("aria-expanded", "false");
    expect(within(feed()).getAllByRole("button")).toHaveLength(3);

    async function choose(label: string) {
      await user.click(filter);
      const menu = await screen.findByRole("menu", { name: "记录类型选项" });
      expect(within(menu).getAllByRole("menuitemradio")).toHaveLength(4);
      await user.click(within(menu).getByRole("menuitemradio", { name: label }));
      expect(filter).toHaveAttribute("aria-expanded", "false");
    }

    await choose("娱乐");
    expect(filter).toHaveTextContent("娱乐");
    expect(within(feed()).getByText("星际穿越")).toBeInTheDocument();
    expect(within(feed()).queryByText("间隔重复记忆法")).not.toBeInTheDocument();
    expect(within(feed()).queryByText("江南行")).not.toBeInTheDocument();

    await choose("阅读");
    expect(filter).toHaveTextContent("阅读");
    expect(within(feed()).getByText("间隔重复记忆法")).toBeInTheDocument();
    expect(within(feed()).queryByText("星际穿越")).not.toBeInTheDocument();
    expect(within(feed()).queryByText("江南行")).not.toBeInTheDocument();

    await choose("旅行");
    expect(filter).toHaveTextContent("旅行");
    expect(within(feed()).getByText("江南行")).toBeInTheDocument();
    expect(within(feed()).queryByText("星际穿越")).not.toBeInTheDocument();
    expect(within(feed()).queryByText("间隔重复记忆法")).not.toBeInTheDocument();
  });

  it("三张卡分别打开 11 / 12 / 13，‹ 返回回到屏 2", async () => {
    await seed();
    const user = userEvent.setup();
    renderArchive();

    const cases: Array<[string, RegExp]> = [
      ["娱乐", /娱乐/],
      ["阅读", /阅读/],
      ["旅行足迹", /旅行足迹/],
    ];

    for (const [card, heading] of cases) {
      await user.click(await screen.findByRole("button", { name: card }));
      expect(screen.getByRole("heading", { name: heading })).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "返回档案" }));
      expect(document.querySelector(".catgrid")).not.toBeNull();
      expect(document.querySelector(".archive-overlay")).toBeNull();
    }
  });
});

describe("屏 14 / 15 / 48 · 搜索三态", () => {
  it("输入态：标题为搜索、没有历史时不渲染最近搜索", async () => {
    await seed();
    const user = userEvent.setup();
    renderArchive();

    await user.click(await screen.findByRole("button", { name: /搜索作品、城市、知识点/ }));
    expect(screen.getByRole("heading", { name: /搜索 🔍/ })).toBeInTheDocument();
    expect(document.querySelector(".search-recent")).toBeNull();
    expect(screen.getByRole("group", { name: "热门搜索" })).toBeInTheDocument();
    expect(searchInput()).toHaveValue("");
  });

  it("点击热门搜索词会填入关键词并展示结果", async () => {
    await seed();
    const user = userEvent.setup();
    renderArchive();

    await user.click(searchEntry());
    await user.click(screen.getByRole("button", { name: "星际穿越" }));
    expect(searchInput()).toHaveValue("星际穿越");
    expect(document.querySelectorAll(".search-hit")).toHaveLength(1);
  });

  it("有命中进入结果态，类型 chip 计数与命中行一致", async () => {
    await seed();
    const user = userEvent.setup();
    renderArchive();

    await user.click(searchEntry());
    await user.type(searchInput(), "星际");

    expect(screen.getByRole("heading", { name: "搜索结果" })).toBeInTheDocument();
    const hits = document.querySelectorAll(".search-hit");
    expect(hits).toHaveLength(1);
    expect(hits[0]).toHaveTextContent("星际穿越");

    const chips = Array.from(
      document.querySelectorAll(".search-view .archive-type-chips button"),
    );
    const total = chips.find((chip) => chip.textContent?.trim() === "全部");
    expect(chips).toHaveLength(4);
    expect(total).toHaveAttribute("aria-pressed", "true");
    expect(chips.filter((chip) => chip.classList.contains("active"))).toHaveLength(1);
  });

  it("零命中进入 48 整屏空态，CTA 回输入态并全选原关键词", async () => {
    await seed();
    const user = userEvent.setup();
    renderArchive();

    await user.click(searchEntry());
    await user.type(searchInput(), "量子纠缠");

    expect(document.querySelectorAll(".search-hit")).toHaveLength(0);
    expect(screen.getByText(/没有找到相关记录/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "🔎 换个关键词" }));
    const input = searchInput() as HTMLInputElement;
    expect(input).toHaveFocus();
    expect(input).toHaveValue("量子纠缠");
    expect([input.selectionStart, input.selectionEnd]).toEqual([0, 4]);
  });

  it("提交后写入最近搜索，重开 14 能看到这一条", async () => {
    await seed();
    const user = userEvent.setup();
    renderArchive();

    await user.click(searchEntry());
    await user.type(searchInput(), "星际{Enter}");
    await user.click(screen.getByRole("button", { name: "返回档案" }));

    await user.click(searchEntry());
    const recent = document.querySelector(".search-recent");
    expect(recent).not.toBeNull();
    expect(
      within(recent as HTMLElement).getByText("星际", { selector: ".lrow-title" }),
    ).toBeInTheDocument();
  });
});

describe("详情层 · 8 / 16 / 17 与来源还原", () => {
  it("结果态进作品详情，返回后结果与关键词都还在", async () => {
    await seed();
    const user = userEvent.setup();
    renderArchive();

    await user.click(searchEntry());
    await user.type(searchInput(), "星际");
    await user.click(document.querySelector(".search-hit") as HTMLElement);

    const detail = await screen.findByRole("region", { name: "作品详情" });
    expect(within(detail).getByRole("heading", { name: "星际穿越" })).toBeInTheDocument();
    expect(detail.querySelector(".timeline .tl-item")).not.toBeNull();

    await user.click(screen.getByRole("button", { name: "返回列表" }));
    expect(screen.getByRole("heading", { name: "搜索结果" })).toBeInTheDocument();
    expect(searchInput()).toHaveValue("星际");
    expect(document.querySelectorAll(".search-hit")).toHaveLength(1);
  });

  it("阅读 12 以娱乐同款记录行展示书籍和知识，并可进入详情", async () => {
    await seed();
    const repo = createRepositories(db);
    const book = await repo.mediaWorks.create({
      name: "人类简史",
      type: "book",
      tagIds: [],
    });
    await repo.mediaActivities.create({
      workId: book.id,
      status: "completed",
      completionDate: "2026-11-24",
      rating: 4.5,
      attachmentIds: [],
    });
    const user = userEvent.setup();
    renderArchive();

    await user.click(await screen.findByRole("button", { name: "阅读" }));
    const list = document.querySelector(".archive-list") as HTMLElement;
    expect(list.querySelectorAll(".mrow")).toHaveLength(2);
    expect(list.querySelectorAll(".mrow-main")).toHaveLength(2);
    expect(list.querySelector(".archive-empty")).toBeNull();
    await user.click(
      within(list).getByRole("button", { name: "查看间隔重复记忆法详情" }),
    );

    const detail = await screen.findByRole("region", { name: "知识详情" });
    expect(within(detail).getByText("未评分")).toBeInTheDocument();
    expect(detail.querySelector(".paper-preview")).not.toBeNull();

    await user.click(screen.getByRole("button", { name: "返回列表" }));
    expect(screen.getByRole("heading", { name: /阅读/ })).toBeInTheDocument();
  });

  it("旅行页移除管理面板，新增直接进入旅行录入", async () => {
    await seed();
    const user = userEvent.setup();
    renderArchive();

    await user.click(await screen.findByRole("button", { name: "旅行足迹" }));
    expect(screen.queryByText(/旅程记录与编辑/)).not.toBeInTheDocument();
    expect(
      screen.queryByText("管理可复用的城市、景点和同行人"),
    ).not.toBeInTheDocument();

    const header = document.querySelector(".archive-list .sub-header") as HTMLElement;
    await user.click(within(header).getByRole("button", { name: "新增旅程" }));
    const entry = await screen.findByRole("dialog", { name: "记一笔 ✨" });
    expect(within(entry).getByRole("tab", { name: "✈️ 旅行" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(within(entry).getByRole("combobox", { name: "城市 🏙️" })).toBeVisible();
    expect(within(entry).getByRole("combobox", { name: "景点 1" })).toBeVisible();
    expect(within(entry).getByRole("textbox", { name: "酒店 1" })).toBeVisible();
    expect(within(entry).getByRole("group", { name: "城市综合评价 ⭐" })).toBeVisible();
  });

  it("旅行足迹 13 → 17 城市详情 → 返回 13", async () => {
    await seed();
    const user = userEvent.setup();
    renderArchive();

    await user.click(await screen.findByRole("button", { name: "旅行足迹" }));
    await user.click(screen.getByRole("button", { name: /苏州，到访 1 次/ }));

    const detail = await screen.findByRole("region", { name: "城市旅行详情" });
    expect(await within(detail).findByRole("heading", { name: /苏州/ })).toBeInTheDocument();
    expect(detail.querySelector(".timeline .tl-item")).not.toBeNull();

    await user.click(screen.getByRole("button", { name: "返回旅行足迹" }));
    expect(screen.getByRole("heading", { name: /旅行足迹/ })).toBeInTheDocument();
  });

  it("屏 11 点击作品行直接进入屏 8 详情", async () => {
    await seed();
    const user = userEvent.setup();
    renderArchive();

    await user.click(await screen.findByRole("button", { name: "娱乐" }));
    await user.click(document.querySelector(".archive-list .mrow-main") as HTMLElement);

    const detail = await screen.findByRole("region", { name: "作品详情" });
    expect(within(detail).getByRole("heading", { name: "星际穿越" })).toBeInTheDocument();
    expect(detail.querySelector(".timeline .tl-item")).not.toBeNull();
  });

  it("支持从总览深链打开指定作品详情", async () => {
    const { work } = await seed();
    renderArchive(`/archive?tab=media&work=${work.id}`);

    const detail = await screen.findByRole("region", { name: "作品详情" });
    expect(within(detail).getByRole("heading", { name: "星际穿越" })).toBeInTheDocument();
  });

  it("列表筛选状态在进出详情后保持", async () => {
    await seed();
    const user = userEvent.setup();
    renderArchive();

    await user.click(await screen.findByRole("button", { name: "娱乐" }));
    const chips = within(
      screen.getByRole("group", { name: "作品类型" }),
    );
    await user.click(chips.getByRole("button", { name: /电影/ }));
    expect(document.querySelectorAll(".archive-list .mrow")).toHaveLength(1);

    await user.click(
      within(document.querySelector(".archive-list") as HTMLElement).getByRole(
        "button",
        { name: "查看星际穿越详情" },
      ),
    );
    await user.click(await screen.findByRole("button", { name: "返回列表" }));
    expect(
      within(screen.getByRole("group", { name: "作品类型" })).getByRole(
        "button",
        { name: /电影/ },
      ),
    ).toHaveAttribute("aria-pressed", "true");
    expect(document.querySelectorAll(".archive-list .mrow")).toHaveLength(1);
  });
});
