import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { EventDefinition } from "../../db/models";
import { DEFAULT_REMINDER_PREFERENCES } from "../profile/profile-view";
import { CadenceEventForm } from "./CadenceEventForm";
import type { CadenceData } from "./useCadenceData";

function definition(overrides: Partial<EventDefinition> = {}): EventDefinition {
  return {
    id: "event-1",
    createdAt: 0,
    updatedAt: 0,
    deletedAt: null,
    name: "洗车",
    iconKey: "carWash",
    showOnHome: true,
    enabled: true,
    ...overrides,
  } as EventDefinition;
}

function fakeCadence() {
  return {
    busy: false,
    error: "",
    preferences: { ...DEFAULT_REMINDER_PREFERENCES },
    saveDefinition: vi.fn(async () => true),
    setDefinitionPatch: vi.fn(async () => true),
  } as unknown as CadenceData & {
    saveDefinition: ReturnType<typeof vi.fn>;
    setDefinitionPatch: ReturnType<typeof vi.fn>;
  };
}

describe("CadenceEventForm：屏 18 / 20 表单（I-04 §5 G3）", () => {
  it("屏 18：sheet-head 标题/副标题 + 9 个图标按钮 + 保存事件，无警告框与删除入口", () => {
    render(
      <CadenceEventForm
        cadence={fakeCadence()}
        onClose={vi.fn()}
        onSaved={vi.fn()}
      />,
    );
    expect(screen.getByRole("heading", { name: "新建事件 ⏰" })).toBeInTheDocument();
    expect(screen.getByText("给重要的事设置一个节奏")).toBeInTheDocument();
    expect(screen.getAllByRole("radio")).toHaveLength(9);
    expect(screen.getByLabelText("首次发生日期")).toBeRequired();
    expect(screen.getByRole("button", { name: "保存事件 ✨" })).toBeInTheDocument();
    expect(screen.queryByText(/修改周期只影响/)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /删除这个事件/ })).not.toBeInTheDocument();
  });

  it("屏 18：事件名称必填，原生校验拦截空表单", async () => {
    const user = userEvent.setup();
    const cadence = fakeCadence();
    render(
      <CadenceEventForm
        cadence={cadence}
        onClose={vi.fn()}
        onSaved={vi.fn()}
      />,
    );
    expect(screen.getByRole("textbox", { name: "事件名称" })).toBeRequired();
    await user.click(screen.getByRole("button", { name: "保存事件 ✨" }));
    expect(cadence.saveDefinition).not.toHaveBeenCalled();
  });

  it("屏 18：提交时把周期/阈值/开关装配进 draft，成功后回调关层", async () => {
    const user = userEvent.setup();
    const cadence = fakeCadence();
    const onSaved = vi.fn();
    render(
      <CadenceEventForm
        cadence={cadence}
        onClose={vi.fn()}
        onSaved={onSaved}
      />,
    );
    await user.type(screen.getByRole("textbox", { name: "事件名称" }), "年度体检");
    await user.type(screen.getByRole("textbox", { name: "分类（可选）" }), "健康");
    fireEvent.change(screen.getByLabelText("首次发生日期"), {
      target: { value: "2026-11-08" },
    });
    await user.type(screen.getByRole("spinbutton", { name: "周期数值" }), "90");
    await user.selectOptions(screen.getByRole("combobox", { name: "周期单位" }), "days");
    await user.clear(screen.getByRole("spinbutton", { name: "提醒阈值" }));
    await user.type(screen.getByRole("spinbutton", { name: "提醒阈值" }), "7");
    await user.click(screen.getByRole("radio", { name: "🏥 体检" }));
    await user.click(screen.getByRole("button", { name: "保存事件 ✨" }));
    expect(cadence.saveDefinition).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "年度体检",
        category: "健康",
        firstOccurredDate: "2026-11-08",
        iconKey: "checkup",
        period: { unit: "days", value: 90 },
        reminderThresholdDays: 7,
        showOnHome: true,
        enabled: true,
      }),
      undefined,
    );
    expect(onSaved).toHaveBeenCalled();
  });

  it("屏 20：warn-box 与 danger-btn 就位，删除入口只推栈不直接删除", async () => {
    const user = userEvent.setup();
    const onDelete = vi.fn();
    const cadence = fakeCadence();
    render(
      <CadenceEventForm
        cadence={cadence}
        definition={definition()}
        onClose={vi.fn()}
        onSaved={vi.fn()}
        onDelete={onDelete}
      />,
    );
    expect(screen.getByRole("heading", { name: "编辑事件 ⚙️" })).toBeInTheDocument();
    expect(
      screen.getByText("⚠️ 修改周期只影响后续提醒计算，已有历史记录保持不变。"),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "保存修改 ✨" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /删除这个事件/ }));
    expect(onDelete).toHaveBeenCalledOnce();
    expect(cadence.saveDefinition).not.toHaveBeenCalled();
  });

  it("自动事件进 20：字段只读、不渲染删除入口，保存走补丁接口", async () => {
    const user = userEvent.setup();
    const cadence = fakeCadence();
    render(
      <CadenceEventForm
        cadence={cadence}
        definition={definition({ kind: "automatic", automaticSource: "last-movie" })}
        onClose={vi.fn()}
        onSaved={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    expect(screen.getByRole("textbox", { name: "事件名称" })).toBeDisabled();
    expect(screen.getAllByRole("radio").every((radio) => radio.hasAttribute("disabled"))).toBe(true);
    expect(screen.queryByRole("button", { name: /删除这个事件/ })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "保存设置 ✨" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "保存设置 ✨" }));
    expect(cadence.setDefinitionPatch).toHaveBeenCalledWith(
      "event-1",
      { enabled: true },
      "事件设置已更新。",
    );
    expect(cadence.saveDefinition).not.toHaveBeenCalled();
  });
});
