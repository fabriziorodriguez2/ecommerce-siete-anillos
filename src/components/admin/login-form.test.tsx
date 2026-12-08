import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { LoginForm } from "./login-form";

vi.mock("@/modules/auth/actions", () => ({
  loginAction: vi.fn(async () => ({})),
}));

describe("LoginForm", () => {
  afterEach(cleanup);
  it("permite mostrar y volver a ocultar la contraseña", () => {
    render(<LoginForm />);
    const password = screen.getByLabelText("Contraseña");
    expect(password).toHaveAttribute("type", "password");
    fireEvent.click(screen.getByRole("button", { name: "Mostrar clave" }));
    expect(password).toHaveAttribute("type", "text");
    fireEvent.click(screen.getByRole("button", { name: "Ocultar clave" }));
    expect(password).toHaveAttribute("type", "password");
  });
});
