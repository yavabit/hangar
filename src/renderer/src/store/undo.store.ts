import { create } from "zustand";
import { UNDO_DURATION_MS } from "@common/utils/undoDuration";

type Notice = { token: string; label: string; expiresAt: number };
type State = {
  notices: Notice[];
  add: (item: Omit<Notice, "expiresAt">) => void;
  remove: (token: string) => void;
};
export const useUndoStore = create<State>((set) => ({
  notices: [],
  add: (item) => {
    set((state) => ({
      notices: [
        ...state.notices,
        { ...item, expiresAt: Date.now() + UNDO_DURATION_MS },
      ],
    }));
    window.setTimeout(
      () => useUndoStore.getState().remove(item.token),
      UNDO_DURATION_MS,
    );
  },
  remove: (token) =>
    set((state) => ({
      notices: state.notices.filter((item) => item.token !== token),
    })),
}));
