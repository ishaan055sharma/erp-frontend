import type { Role } from "./types";

export const can = {
  manageCustomers: (r?: Role) => r === "ADMIN" || r === "SALES",
  manageProducts: (r?: Role) => r === "ADMIN" || r === "WAREHOUSE",
  manageStock: (r?: Role) => r === "ADMIN" || r === "WAREHOUSE",
  createChallan: (r?: Role) => r === "ADMIN" || r === "SALES",
  confirmChallan: (r?: Role) => r === "ADMIN" || r === "SALES" || r === "WAREHOUSE",
  cancelChallan: (r?: Role) => r === "ADMIN" || r === "SALES",
};
