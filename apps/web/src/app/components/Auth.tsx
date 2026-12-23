"use client";

import { signIn, signOut, useSession } from "next-auth/react";

export default function Auth() {
  const { data: session, status } = useSession();
  // why do we need to check for status? Because the session might not be immediately available, and we want to handle that case gracefully. If the session is still loading, we can show a loading indicator or message to the user.
  // why we dont use data as the session? Because the useSession hook returns an object with two properties: data and status. The data property contains the session object, while the status property indicates the current state of the session (loading, authenticated, or unauthenticated). By destructuring the data property as session, we can easily access the session object without having to reference it as data.session , in short data return s the session object and status returns the status of the session which can be loading, authenticated or unauthenticated. the data : session in whcih colon is used to rename the data property to session for easier access , it is called 

  if (status === "loading") {
    return <p className="text-sm text-gray-500">Checking session...</p>;
  }

  return (
    <div className="flex items-center gap-4">
      {session ? ( 
        <> 
          <span className="text-sm font-medium">
            Signed in as {session.user?.email}
          </span>
          <button
            onClick={() => signOut()}
            className="rounded bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
          >
            Sign Out
          </button>
        </>
      ) : (
        <button
          onClick={() => signIn("google")}
          className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          Sign in with Google
        </button>
      )}
    </div>
  );
}


