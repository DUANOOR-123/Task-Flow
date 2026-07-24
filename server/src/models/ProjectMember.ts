import mongoose, { Schema, type Document } from "mongoose";

export interface ProjectMemberDocument extends Document {
  userId: string;
  projectId: string;
  role: "owner" | "member";
  joinedAt: string;
}

const ProjectMemberSchema = new Schema<ProjectMemberDocument>({
  userId: { type: String, required: true, index: true },
  projectId: { type: String, required: true, index: true },
  role: { type: String, enum: ["owner", "member"], required: true },
  joinedAt: { type: String, required: true },
});

ProjectMemberSchema.index({ projectId: 1, userId: 1 }, { unique: true });

export const ProjectMemberModel = mongoose.model<ProjectMemberDocument>(
  "ProjectMember",
  ProjectMemberSchema
);
