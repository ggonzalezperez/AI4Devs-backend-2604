import { Request, Response } from 'express';
import { getCandidatesByPosition } from '../../application/services/positionService';

export const getCandidatesByPositionController = async (req: Request, res: Response) => {
    try {
        if (!/^\d+$/.test(req.params.id)) {
            return res.status(400).json({ error: 'Invalid position ID format' });
        }
        const positionId = Number(req.params.id);

        const candidates = await getCandidatesByPosition(positionId);
        if (candidates === null) {
            return res.status(404).json({ error: 'Position not found' });
        }

        res.json(candidates);
    } catch (error) {
        res.status(500).json({ error: 'Internal Server Error' });
    }
};
