import mongoose from 'mongoose';

const TodoSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    completed: { type: Boolean, required: true, default: false }
  },
  { timestamps: true }
);

export default TodoSchema;
