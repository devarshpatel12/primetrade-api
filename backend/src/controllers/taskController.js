const Task = require('../models/Task');
const AppError = require('../utils/AppError');
const catchAsync = require('../utils/catchAsync');

// ─── GET /api/v1/tasks ───────────────────────────────────────────────────────
exports.getTasks = catchAsync(async (req, res) => {
  const { status, priority, page = 1, limit = 20 } = req.query;
  const pageNum = Math.max(parseInt(page), 1);
  const limitNum = Math.min(parseInt(limit), 100);
  const skip = (pageNum - 1) * limitNum;

  // Admins see all tasks; users see only their own
  const filter = req.user.role === 'admin' ? {} : { owner: req.user._id };
  if (status) filter.status = status;
  if (priority) filter.priority = priority;

  const [tasks, total] = await Promise.all([
    Task.find(filter)
      .populate('owner', 'name email')
      .skip(skip)
      .limit(limitNum)
      .sort({ createdAt: -1 }),
    Task.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    total,
    page: pageNum,
    pages: Math.ceil(total / limitNum),
    tasks,
  });
});

// ─── GET /api/v1/tasks/:id ───────────────────────────────────────────────────
exports.getTask = catchAsync(async (req, res, next) => {
  const task = await Task.findById(req.params.id).populate('owner', 'name email');
  if (!task) return next(new AppError('Task not found.', 404));

  // Users can only read their own tasks
  if (req.user.role !== 'admin' && task.owner._id.toString() !== req.user._id.toString()) {
    return next(new AppError('Access denied.', 403));
  }

  res.status(200).json({ success: true, task });
});

// ─── POST /api/v1/tasks ──────────────────────────────────────────────────────
exports.createTask = catchAsync(async (req, res) => {
  const { title, description, status, priority } = req.body;
  const task = await Task.create({
    title,
    description,
    status,
    priority,
    owner: req.user._id,
  });
  res.status(201).json({ success: true, task });
});

// ─── PATCH /api/v1/tasks/:id ─────────────────────────────────────────────────
exports.updateTask = catchAsync(async (req, res, next) => {
  const task = await Task.findById(req.params.id);
  if (!task) return next(new AppError('Task not found.', 404));

  if (req.user.role !== 'admin' && task.owner.toString() !== req.user._id.toString()) {
    return next(new AppError('Access denied.', 403));
  }

  const allowed = ['title', 'description', 'status', 'priority'];
  allowed.forEach((field) => {
    if (req.body[field] !== undefined) task[field] = req.body[field];
  });

  await task.save();
  res.status(200).json({ success: true, task });
});

// ─── DELETE /api/v1/tasks/:id ────────────────────────────────────────────────
exports.deleteTask = catchAsync(async (req, res, next) => {
  const task = await Task.findById(req.params.id);
  if (!task) return next(new AppError('Task not found.', 404));

  if (req.user.role !== 'admin' && task.owner.toString() !== req.user._id.toString()) {
    return next(new AppError('Access denied.', 403));
  }

  await task.deleteOne();
  res.status(200).json({ success: true, message: 'Task deleted.' });
});

// ─── GET /api/v1/tasks/admin/all  (admin only) ──────────────────────────────
exports.adminGetAllTasks = catchAsync(async (req, res) => {
  const tasks = await Task.find()
    .populate('owner', 'name email role')
    .sort({ createdAt: -1 });
  res.status(200).json({ success: true, total: tasks.length, tasks });
});
