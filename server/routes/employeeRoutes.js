import express from 'express';
import {
  getEmployees,
  addEmployee,
  updateEmployee,
  toggleEmployeeStatus
} from '../controllers/employeeController.js';
import { protect, adminOnly } from '../middleware/authMiddleware.js';

const router = express.Router();

// All employee management routes are protected and restricted to Admin
router.get('/', protect, adminOnly, getEmployees);
router.post('/', protect, adminOnly, addEmployee);
router.put('/:id', protect, adminOnly, updateEmployee);
router.put('/:id/toggle-status', protect, adminOnly, toggleEmployeeStatus);

export default router;
