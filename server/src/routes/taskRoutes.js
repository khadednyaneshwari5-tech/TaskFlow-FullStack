import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import mongoose from 'mongoose';
import Task from '../models/Task.js';
import auth from '../middleware/auth.js';

const router = Router();
router.use(auth);

router.get('/', async (req, res, next) => {
  try {
    const filter = { user: req.userId };
    if (req.query.status === 'completed') filter.completed = true;
    if (req.query.status === 'pending') filter.completed = false;
    if (['Low', 'Medium', 'High'].includes(req.query.priority)) filter.priority = req.query.priority;
    if (req.query.search) filter.$or = [
      { title: { $regex: String(req.query.search).slice(0, 80), $options: 'i' } },
      { description: { $regex: String(req.query.search).slice(0, 80), $options: 'i' } }
    ];
    const tasks = await Task.find(filter).sort({ createdAt: -1 });
    res.json({ tasks });
  } catch (error) { next(error); }
});

router.post('/', [body('title').trim().notEmpty().withMessage('Task title is required.')], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ message: errors.array()[0].msg });
    const { title, description = '', priority = 'Medium', dueDate = null } = req.body;
    if (!['Low', 'Medium', 'High'].includes(priority)) return res.status(400).json({ message: 'Invalid priority.' });
    const task = await Task.create({ user: req.userId, title, description, priority, dueDate: dueDate || null });
    res.status(201).json({ task });
  } catch (error) { next(error); }
});

router.put('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid task ID.' });
    const allowed = {};
    for (const key of ['title', 'description', 'priority', 'dueDate', 'completed']) {
      if (req.body[key] !== undefined) allowed[key] = req.body[key];
    }
    if (allowed.title !== undefined && !String(allowed.title).trim()) return res.status(400).json({ message: 'Task title is required.' });
    if (allowed.priority !== undefined && !['Low', 'Medium', 'High'].includes(allowed.priority)) return res.status(400).json({ message: 'Invalid priority.' });
    if (allowed.title !== undefined) allowed.title = String(allowed.title).trim();
    const task = await Task.findOneAndUpdate({ _id: req.params.id, user: req.userId }, allowed, { new: true, runValidators: true });
    if (!task) return res.status(404).json({ message: 'Task not found.' });
    res.json({ task });
  } catch (error) { next(error); }
});

router.patch('/:id/toggle', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid task ID.' });
    const task = await Task.findOne({ _id: req.params.id, user: req.userId });
    if (!task) return res.status(404).json({ message: 'Task not found.' });
    task.completed = !task.completed;
    await task.save();
    res.json({ task });
  } catch (error) { next(error); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid task ID.' });
    const task = await Task.findOneAndDelete({ _id: req.params.id, user: req.userId });
    if (!task) return res.status(404).json({ message: 'Task not found.' });
    res.json({ message: 'Task deleted.' });
  } catch (error) { next(error); }
});

export default router;