import { configureStore } from "@reduxjs/toolkit";
import leadsReducer from "./slices/leadsSlice";
import tasksReducer from "./slices/tasksSlice";
import uiReducer from "./slices/uiSlice";

export const makeStore = () => configureStore({
  reducer: { leads: leadsReducer, tasks: tasksReducer, ui: uiReducer },
  devTools: process.env.NODE_ENV !== "production"
});
export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];
