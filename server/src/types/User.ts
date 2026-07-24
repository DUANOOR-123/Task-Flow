import mongoose, { Schema, type Document } from "mongoose";

export interface UserDocument extends Document {
  id: string;
  name: string;
  email: string;
  password: string;
  createdAt: string;
}

const UserSchema = new Schema<UserDocument>({
  id: { type: String, required: true, unique: true, index: true },
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, index: true },
  password: { type: String, required: true },
  createdAt: { type: String, required: true },
});

export const UserModel = mongoose.model<UserDocument>("User", UserSchema);
