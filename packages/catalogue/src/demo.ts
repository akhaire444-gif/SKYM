export interface DemoAccountDescriptor {
  role: "ADMIN" | "CUSTOMER";
  roleLabel: string;
  name: string;
  email: string;
  password: string;
}

export const DEMO_ACCOUNTS: readonly DemoAccountDescriptor[] = [
  {
    role: "ADMIN",
    roleLabel: "owner",
    name: "Demo Admin",
    email: "admin.demo@skym.local",
    password: "Admin@Demo123",
  },
  {
    role: "ADMIN",
    roleLabel: "staff",
    name: "Demo Sales",
    email: "sales.demo@skym.local",
    password: "Sales@Demo123",
  },
  {
    role: "CUSTOMER",
    roleLabel: "buyer",
    name: "Demo Customer One",
    email: "customer1.demo@skym.local",
    password: "Customer@Demo123",
  },
  {
    role: "CUSTOMER",
    roleLabel: "buyer",
    name: "Demo Customer Two",
    email: "customer2.demo@skym.local",
    password: "Customer@Demo123",
  },
] as const;

export function assertSafeDemoMode(): void {
  if (process.env.NODE_ENV === "production" && process.env.DEMO_MODE === "true") {
    throw new Error(
      "FATAL: Refusing to start with DEMO_MODE=true when NODE_ENV=production."
    );
  }
}

export function isDemoModeEnabled(): boolean {
  assertSafeDemoMode();
  return process.env.NODE_ENV !== "production" && process.env.DEMO_MODE === "true";
}
