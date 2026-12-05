import { LogOut } from "lucide-react";

import { Button } from "@/components/ui/button";
import { logoutAction } from "@/modules/auth/actions";

function LogoutButton() {
  return (
    <form action={logoutAction}>
      <Button type="submit" variant="ghost" size="icon" aria-label="Cerrar sesión">
        <LogOut aria-hidden="true" />
      </Button>
    </form>
  );
}

export { LogoutButton };
