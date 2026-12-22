import type { Employee } from "./model";
export const EMPLOYEE_COLORS = ["#6d3585", "#087f8c", "#b44362", "#a46616", "#3565ad", "#397849", "#8a4a2e", "#606879"];
export function employeeColor(employee: Employee | undefined, index = 0) {
  return employee?.color && /^#[0-9a-fA-F]{6}$/.test(employee.color)
    ? employee.color : employee ? EMPLOYEE_COLORS[Math.max(0, index) % EMPLOYEE_COLORS.length] : "#606879";
}
