import { Router } from 'express';
import { createBoard, getBoards, getBoardById, updateBoard, deleteBoard } from '../controllers/board.controller';
import { addComment, getComments } from '../controllers/comment.controller';
import { authMiddleware } from '../middleware/auth.middleware';

const router = Router();

router.use(authMiddleware);

router.post('/', createBoard);
router.get('/', getBoards);
router.get('/:id', getBoardById);
router.put('/:id', updateBoard);
router.delete('/:id', deleteBoard);

// Comments
router.post('/:boardId/comments', addComment);
router.get('/:boardId/comments', getComments);

export default router;
