import { useContext } from "react";
import { AuthContext } from "../context/authContext.js";

// The only way to read auth context; throws a clear error outside the provider.
export function useAuth() {
  const context = useContext(AuthContext);

  if (context === null) {
    throw new Error(
      "useAuth() was called outside <AuthProvider>. Check that the component " +
        "renders below the provider in App.jsx.",
    );
  }

  return context;
}
