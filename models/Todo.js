import mongoose from 'mongoose';
import TodoSchema from './todoSchema.js';

export default mongoose.model('Todo', TodoSchema);
