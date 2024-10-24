import { create } from "zustand";
import { createJSONStorage,persist } from "zustand/middleware";

interface UserState {
  id: number | null;
  username: string | null;
  role: string | null;
  setUser: (id: number, username: string, role: string) => void;
  clearUser: () => void;
}

export const useUserStore = create<UserState>()(
  persist(
    (set) => ({
      id: null,
      username: null,
      role: null,
      setUser: (id, username, role) => set({ id, username, role }),
      clearUser: () => set({ id: null, username: null, role: null }),
    }),
    {
      name: "user-store", // 存储在 storage 中的 key
      storage: createJSONStorage(() => localStorage), // 使用 localStorage 作为存储
      // 使用 partialize 可以只存储部分
      // partialize: (state) => ({ id: state.id, username: state.username, role: state.role }),
      onRehydrateStorage: () => (state) => {
        console.log("hydration starts", state);
      },
    },
  ),
);
