"use client";

import { useState, useEffect } from "react";
import { MdAccessTime } from "react-icons/md";
import { Input } from "@/components/ui/input";

interface DateTimePickerProps {
   /** Nome do campo para o leitor de tela. */
   rotulo: string;
   /** `id` do campo da data. */
   id?: string;
   value: string; // ISOString
   setValue: (val: string) => void;
   max?: string;
   min?: string;
}

export function DateTimePicker({
   rotulo,
   id,
   value,
   setValue,
   max,
   min,
}: DateTimePickerProps) {
   const [date, setDate] = useState("");
   const [time, setTime] = useState("");

   useEffect(() => {
      if (value) {
         setDate(value.slice(0, 10));
         setTime(value.slice(11, 16));
      }
   }, [value]);

   function handleChange(newDate: string, newTime: string) {
      if (newDate && newTime) {
         setValue(`${newDate}T${newTime}:00`);
      } else {
         setValue("");
      }
   }

   return (
      <div className="flex gap-2">
         <div className="w-36">
            <Input
               id={id}
               type="date"
               className="h-9"
               aria-label={`${rotulo}: data`}
               value={date}
               min={min?.slice(0, 10)}
               max={max?.slice(0, 10) ?? "9999-12-31"}
               onChange={(e) => {
                  setDate(e.target.value);
                  handleChange(e.target.value, time);
               }}
            />
         </div>
         <div className="relative w-24">
            <Input
               type="time"
               className="h-9"
               aria-label={`${rotulo}: hora`}
               value={time}
               onChange={(e) => {
                  setTime(e.target.value);
                  handleChange(date, e.target.value);
               }}
            />
            <MdAccessTime
               aria-hidden
               className="pointer-events-none absolute top-1/2 right-2 size-4 -translate-y-1/2 text-slate-600"
            />
         </div>
      </div>
   );
}
