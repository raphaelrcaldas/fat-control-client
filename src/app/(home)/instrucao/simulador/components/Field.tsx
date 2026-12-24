import clsx from "clsx";
import { Label } from "flowbite-react";

interface FieldProps {
   id?: string;
   label: string;
   children: React.ReactNode;
   className?: string;
}

export default function Field({ id, label, children, className }: FieldProps) {
   return (
      <div className={clsx("flex flex-col gap-1", className)}>
         <Label htmlFor={id} className="text-xs">
            {label}
         </Label>
         {children}
      </div>
   );
}
