import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import prisma from '../prisma';

export const addComment = async (req: AuthRequest, res: Response) => {
  const { boardId } = req.params;
  const { content, position } = req.body;
  const userId = req.user?.id;

  if (!userId) return res.status(401).json({ message: 'Unauthorized' });

  try {
    const comment = await prisma.comment.create({
      data: {
        content,
        position,
        boardId,
        userId,
      },
      include: { user: { select: { name: true, avatar: true } } }
    });
    res.status(201).json(comment);
  } catch (error) {
    res.status(500).json({ message: 'Error adding comment', error });
  }
};

export const getComments = async (req: AuthRequest, res: Response) => {
  const { boardId } = req.params;

  try {
    const comments = await prisma.comment.findMany({
      where: { boardId },
      include: { user: { select: { name: true, avatar: true } } },
      orderBy: { createdAt: 'desc' }
    });
    res.json(comments);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching comments', error });
  }
};
