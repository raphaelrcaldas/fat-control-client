import { useId, type ReactNode } from "react";

export default function FormSection({
   title,
   subtitle,
   children,
}: {
   title: string;
   subtitle?: string;
   children: ReactNode;
}) {
   const titleId = useId();
   return (
      <section
         aria-labelledby={titleId}
         className="space-y-3 border-t border-gray-200 pt-3.5 dark:border-gray-700"
      >
         <div>
            <h4
               id={titleId}
               className="text-xs font-semibold text-gray-900 dark:text-white"
            >
               {title}
            </h4>
            {subtitle && (
               <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                  {subtitle}
               </p>
            )}
         </div>
         {children}
      </section>
   );
}
