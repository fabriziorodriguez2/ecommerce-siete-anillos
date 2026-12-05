import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";

import { DemoActionDialog } from "@/components/admin/demo-action-dialog";

describe("DemoActionDialog", () => {
  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = function showModal() {
      this.open = true;
    };
    HTMLDialogElement.prototype.close = function close() {
      this.open = false;
    };
  });

  it("aclara que la acción visual no persiste cambios", async () => {
    const user = userEvent.setup();

    render(
      <DemoActionDialog
        triggerLabel="Ajustar"
        title="Ajuste demostrativo"
        description="Este cambio es solamente visual."
      />,
    );

    await user.click(screen.getByRole("button", { name: "Ajustar" }));
    await user.click(screen.getByRole("button", { name: "Probar acción" }));

    expect(screen.getByRole("status")).toHaveTextContent("No se guardó ningún cambio");
  });
});
