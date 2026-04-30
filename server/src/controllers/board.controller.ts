import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import prisma from '../prisma';

export const createBoard = async (req: AuthRequest, res: Response) => {
  const { title, description } = req.body;
  const userId = req.user?.id;

  if (!userId) return res.status(401).json({ message: 'Unauthorized' });

  try {
    const board = await prisma.board.create({
      data: {
        title,
        description,
        ownerId: userId,
      },
    });
    res.status(201).json(board);
  } catch (error) {
    res.status(500).json({ message: 'Error creating board', error });
  }
};

export const getBoards = async (req: AuthRequest, res: Response) => {
  const userId = req.user?.id;
  if (!userId) return res.status(401).json({ message: 'Unauthorized' });

  try {
    const boards = await prisma.board.findMany({
      where: {
        OR: [
          { ownerId: userId },
          { collaborators: { some: { userId } } }
        ]
      },
      include: {
        owner: { select: { name: true, email: true } },
        collaborators: true
      },
      orderBy: { updatedAt: 'desc' }
    });
    res.json(boards);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching boards', error });
  }
};

export const getBoardById = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const userId = req.user?.id;

  try {
    const board = await prisma.board.findUnique({
      where: { id },
      include: {
        owner: { select: { id: true, name: true, email: true } },
        collaborators: { include: { user: { select: { name: true, email: true } } } },
        comments: { include: { user: { select: { name: true, avatar: true } } } }
      }
    });

    if (!board) return res.status(404).json({ message: 'Board not found' });

    // Check permissions
    const isOwner = board.ownerId === userId;
    const isCollaborator = board.collaborators.some(c => c.userId === userId);

    if (!isOwner && !isCollaborator) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json(board);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching board', error });
  }
};

export const updateBoard = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { title, description, elements, thumbnail } = req.body;
  const userId = req.user?.id;

  try {
    const board = await prisma.board.findUnique({ where: { id } });
    if (!board) return res.status(404).json({ message: 'Board not found' });

    // Only owner or editor can update
    const collaborator = await prisma.collaborator.findUnique({
      where: { boardId_userId: { boardId: id, userId: userId! } }
    });

    if (board.ownerId !== userId && (!collaborator || collaborator.role !== 'EDITOR')) {
      return res.status(403).json({ message: 'Permission denied' });
    }

    const updatedBoard = await prisma.board.update({
      where: { id },
      data: {
        title: title !== undefined ? title : board.title,
        description: description !== undefined ? description : board.description,
        elements: elements !== undefined ? elements : board.elements,
        thumbnail: thumbnail !== undefined ? thumbnail : board.thumbnail,
      }
    });

    res.json(updatedBoard);
  } catch (error) {
    res.status(500).json({ message: 'Error updating board', error });
  }
};

export const deleteBoard = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const userId = req.user?.id;

  try {
    const board = await prisma.board.findUnique({ where: { id } });
    if (!board) return res.status(404).json({ message: 'Board not found' });

    if (board.ownerId !== userId) {
      return res.status(403).json({ message: 'Only owners can delete boards' });
    }

    await prisma.board.delete({ where: { id } });
    res.json({ message: 'Board deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting board', error });
  }
};
