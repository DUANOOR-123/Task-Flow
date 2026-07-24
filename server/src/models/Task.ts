import mongoose, { Schema, type Document } from "mongoose";

export interface TaskDocument extends Document {
  id: string;
  projectId: string;
  title: string;
  description: string;
  status: "todo" | "in-progress" | "review" | "done";
  priority: "low" | "medium" | "high" | "urgent";
  assigneeId: string | null;
  dueDate: string | null;
  position: number;
  createdAt: string;
  updatedAt: string;
}

const TaskSchema = new Schema<TaskDocument>({
  id: { type: String, required: true, unique: true, index: true },
  projectId: { type: String, required: true, index: true },
  title: { type: String, required: true },
  description: { type: String, default: "" },
  status: { type: String, enum: ["todo", "in-progress", "review", "done"], default: "todo", index: true },
  priority: { type: String, enum: ["low", "medium", "high", "urgent"], default: "medium" },
  assigneeId: { type: String, default: null, index: true },
  dueDate: { type: String, default: null },
  position: { type: Number, default: 0, index: true },
  createdAt: { type: String, required: true },
  updatedAt: { type: String, required: true },
});

export const TaskModel = mongoose.model<TaskDocument>("Task", TaskSchema);
