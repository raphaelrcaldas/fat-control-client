import type { FuncType, OperType, TripFuncFields } from "services/routes/funcs";
import type { CrewMember } from "services/routes/trips";

export type Trip = CrewMember;

/** O que `TripFields` preenche. */
export type TripFormFields = {
   trig: string;
   func: FuncType;
   oper: OperType;
   proj: string;
   data_op: string;
};

export type TripRegisterFormFields = TripFormFields & {
   user_id: number;
   active: boolean;
};

export type { FuncType, OperType, TripFuncFields };
