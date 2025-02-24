import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

interface UserState {
  id: number | null;
  username: string | null;
  role: string | null;
  envVariables: {
    REMOTE_URL: string | null;
    UPLOAD_FILE_URL: string | null;
  } | null;
  setUser: (id: number, username: string, role: string) => void;
  setEnvVariables: (env: { REMOTE_URL: string; UPLOAD_FILE_URL: string }) => void;
  clearUser: () => void;
}

export const useUserStore = create<UserState>()(
  persist(
    (set) => ({
      id: null,
      username: null,
      role: null,
      envVariables: null,
      setUser: (id, username, role) => set({ id, username, role }),
      setEnvVariables: (env) => set({ envVariables: env }),
      clearUser: () => set({ id: null, username: null, role: null, envVariables: null }),
    }),
    {
      name: "user-store",
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
