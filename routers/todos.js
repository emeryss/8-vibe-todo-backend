import { Router } from 'express';
import mongoose from 'mongoose';
import Todo from '../models/Todo.js';

const router = Router();

// GET /todos - list todos
router.get('/', async (req, res) => {
  try {
    const todos = await Todo.find().sort({ createdAt: -1 });
    return res.json(todos);
  } catch (err) {
    return res.status(500).json({ error: '서버 오류', detail: err.message });
  }
});

// POST /todos - create a new todo
router.post('/', async (req, res) => {
  try {
    const { title } = req.body;
    if (!title || typeof title !== 'string' || title.trim().length === 0) {
      return res.status(400).json({ error: 'title은 필수입니다.' });
    }
    const todo = await Todo.create({ title: title.trim() });
    return res.status(201).json(todo);
  } catch (err) {
    return res.status(500).json({ error: '서버 오류', detail: err.message });
  }
});

// PATCH /todos/:id - update fields of a todo
router.patch('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: '유효하지 않은 id입니다.' });
    }

    const updates = {};
    if (typeof req.body.title === 'string') {
      const trimmed = req.body.title.trim();
      if (trimmed.length === 0) {
        return res.status(400).json({ error: 'title은 빈 문자열일 수 없습니다.' });
      }
      updates.title = trimmed;
    }
    if (typeof req.body.completed === 'boolean') {
      updates.completed = req.body.completed;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ error: '수정할 필드가 없습니다.' });
    }

    const todo = await Todo.findByIdAndUpdate(id, updates, { new: true, runValidators: true });
    if (!todo) {
      return res.status(404).json({ error: '할 일을 찾을 수 없습니다.' });
    }
    return res.json(todo);
  } catch (err) {
    return res.status(500).json({ error: '서버 오류', detail: err.message });
  }
});

// DELETE /todos/:id - delete a todo
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: '유효하지 않은 id입니다.' });
    }

    const deleted = await Todo.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ error: '할 일을 찾을 수 없습니다.' });
    }
    return res.status(204).send();
  } catch (err) {
    return res.status(500).json({ error: '서버 오류', detail: err.message });
  }
});

export default router;
