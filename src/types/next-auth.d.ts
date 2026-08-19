import { DefaultSession } from "next-auth";
import { UserRole } from "@prisma/client";

declare module "next-auth" {
  interface User {
    role: UserRole;
    officeId: string;
  }

  interface Session {
    user: {
      id: string;
      role: UserRole;
      officeId: string;
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    role: UserRole;
    officeId: string;
  }
}

export {};
