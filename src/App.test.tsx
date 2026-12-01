import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import App from "./App";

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
      within(navigation).getByRole("link", { name: "关键事件" }),
    ).toBeInTheDocument();
    expect(
      within(navigation).getByRole("link", { name: "年度考核" }),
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
});
