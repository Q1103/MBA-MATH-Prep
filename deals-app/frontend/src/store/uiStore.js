import { create } from 'zustand';

const useUIStore = create((set) => ({
  unreadNotifications: 0,
  setUnreadNotifications: (count) => set({ unreadNotifications: count }),

  activeModal: null,
  openModal: (name) => set({ activeModal: name }),
  closeModal: () => set({ activeModal: null })
}));

export default useUIStore;
