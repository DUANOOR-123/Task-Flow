import mongoose, { Schema, type Document } from "mongoose";

export interface ProjectDocument extends Document {
  id: string;
  name: string;
  description: string;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
}

const ProjectSchema = new Schema<ProjectDocument>({
  id: { type: String, required: true, unique: true, index: true },
  name: { type: String, required: true },
  description: { type: String, default: "" },
  ownerId: { type: String, required: true, index: true },
  createdAt: { type: String, required: true },
  updatedAt: { type: String, required: true },
});

export const ProjectModel = mongoose.model<ProjectDocument>("Project", ProjectSchema);
