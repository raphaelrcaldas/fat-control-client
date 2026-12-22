"use client";

import clsx from "clsx";
import { getActionChipTheme } from "@/constants/admin/roles";
import type { PermissionDetail } from "services/routes/security/roles";

export function PermissionChip({
   permission,
}: {
   permission: PermissionDetail;
}) {
   const chip = getActionChipTheme(permission.action);

   return (
      <span
         title={permission.description}
         className={clsx(
            "inline-flex items-center rounded-full border px-2.5 py-0.5 text-sm font-medium",
            chip.bg,
            chip.text,
            chip.border
         )}
      >
         {permission.action}
      </span>
   );
}
