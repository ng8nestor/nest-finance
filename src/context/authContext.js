import { createContext } from "react";

// The context object alone, split from the provider and the hook so Fast
// Refresh can hot-swap each module. See docs/NOTES.md#n021.
export const AuthContext = createContext(null);
