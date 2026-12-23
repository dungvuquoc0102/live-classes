import NextAuth from "next-auth";
import { authConfig } from "./auth.config";
import Credentials from "next-auth/providers/credentials";
import { neon } from "@neondatabase/serverless";
import bcrypt from "bcrypt";

const sql = neon(`${process.env.DATABASE_URL}`);

const getUser = async (email: string) => {
  const data = await sql`SELECT * FROM users WHERE email = ${email};`;
  return data[0];
};

export const { auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      async authorize(credentials) {
        if (
          typeof credentials.email === "string" &&
          typeof credentials.password === "string"
        ) {
          const user = await getUser(credentials.email);

          if (!user) return null;

          const isMatchedPassword = await bcrypt.compare(
            credentials.password,
            user.password,
          );

          if (isMatchedPassword) return user;

          return null;
        }

        return null;
      },
    }),
  ],
});

// Client id: abc123 + google   ->   Server

// userId      idOAuth   provider
// 1           abc123  google

//    Google

// Thư viện A có hàm:

// export default function sum: Sum = (a, b) => {
//   return a + b
// }

// export type Sum: (a: number, b: number) => number

// import sum from "A"
