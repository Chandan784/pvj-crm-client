import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { initialTasks } from "@/data/mock/leads";
import type { Task } from "../../types";
const tasksSlice = createSlice({
  name: "tasks", initialState: { items: initialTasks as Task[] },
  reducers: {
    toggleTask(state, action: PayloadAction<string>) {
      const task = state.items.find((item) => item.id === action.payload);
      if (task) task.completed = !task.completed;
    },
    addTask(state, action: PayloadAction<Task>) { state.items.unshift(action.payload); }
  }
});
export const { toggleTask, addTask } = tasksSlice.actions;
export default tasksSlice.reducer;
