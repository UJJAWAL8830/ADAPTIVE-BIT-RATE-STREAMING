import GoogleProvider from "next-auth/providers/google";
import NextAuth from "next-auth"
import {env} from "@/app/config/env";


const handler = NextAuth({
    providers: [
        GoogleProvider({
        clientId: env.googleClientId,
        clientSecret: env.googleClientSecret,
        authorization: {
        params: {
          prompt: "consent",
          access_type: "offline",
          response_type: "code"
        }
      }
        })
    ]
})

export {handler as GET , handler as POST} // get for the initial request and post for the callback , which is a kind of webhook that oauth providers use to send the user back to your application after they have authenticated with the provider