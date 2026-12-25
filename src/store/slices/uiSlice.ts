import { createSlice, PayloadAction } from "@reduxjs/toolkit";
const uiSlice = createSlice({
  name: "ui", initialState: { sidebarCollapsed: false, mobileSidebarOpen: false },
  reducers: {
    toggleSidebar(state) { state.sidebarCollapsed = !state.sidebarCollapsed; },
    setMobileSidebar(state, action: PayloadAction<boolean>) { state.mobileSidebarOpen = action.payload; }
  }
});
export const { toggleSidebar, setMobileSidebar } = uiSlice.actions;
export default uiSlice.reducer;
