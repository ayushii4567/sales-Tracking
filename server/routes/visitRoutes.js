import express from 'express';
import { startVisit, endVisit, getVisits, getActiveVisit } from '../controllers/visitController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// All visit routes require authentication
router.use(protect);

router.get('/', getVisits);
router.get('/active/:employeeId', getActiveVisit);
router.post('/check-in', startVisit);
router.put('/:id/check-out', endVisit);

export default router;
