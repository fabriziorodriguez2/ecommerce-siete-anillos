import { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { QuantitySelector } from "./quantity-selector";

function QuantityHarness() {
  const [value, setValue] = useState(1);
  return <QuantitySelector value={value} onChange={setValue} />;
}

describe("QuantitySelector", () => {
  it("incrementa y decrementa sin bajar del mínimo", async () => {
    const user = userEvent.setup();
    render(<QuantityHarness />);

    const decrease = screen.getByRole("button", { name: "Disminuir cantidad" });
    const increase = screen.getByRole("button", { name: "Aumentar cantidad" });

    expect(decrease).toBeDisabled();
    await user.click(increase);
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(decrease).toBeEnabled();

    await user.click(decrease);
    expect(screen.getByText("1")).toBeInTheDocument();
    expect(decrease).toBeDisabled();
  });
});
