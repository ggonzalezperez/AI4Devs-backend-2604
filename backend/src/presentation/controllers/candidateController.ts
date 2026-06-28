import { Request, Response } from 'express';
import { addCandidate, findCandidateById, updateCandidateStage as updateCandidateStageService } from '../../application/services/candidateService';

// Acepta solo enteros estrictos (number entero o string compuesta solo por
// dígitos). Devuelve null para valores como "1abc", "3.7" o no numéricos.
const parseStrictInteger = (value: unknown): number | null => {
    if (typeof value === 'number') {
        return Number.isInteger(value) ? value : null;
    }
    if (typeof value === 'string' && /^\d+$/.test(value)) {
        return Number(value);
    }
    return null;
};

export const addCandidateController = async (req: Request, res: Response) => {
    try {
        const candidateData = req.body;
        const candidate = await addCandidate(candidateData);
        res.status(201).json({ message: 'Candidate added successfully', data: candidate });
    } catch (error: unknown) {
        if (error instanceof Error) {
            res.status(400).json({ message: 'Error adding candidate', error: error.message });
        } else {
            res.status(400).json({ message: 'Error adding candidate', error: 'Unknown error' });
        }
    }
};

export const getCandidateById = async (req: Request, res: Response) => {
    try {
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
            return res.status(400).json({ error: 'Invalid ID format' });
        }
        const candidate = await findCandidateById(id);
        if (!candidate) {
            return res.status(404).json({ error: 'Candidate not found' });
        }
        res.json(candidate);
    } catch (error) {
        res.status(500).json({ error: 'Internal Server Error' });
    }
};

export const updateCandidateStage = async (req: Request, res: Response) => {
    try {
        const candidateId = parseStrictInteger(req.params.id);
        if (candidateId === null) {
            return res.status(400).json({ error: 'Invalid candidate ID format' });
        }

        const { currentInterviewStep, applicationId } = req.body;
        const parsedInterviewStep = parseStrictInteger(currentInterviewStep);
        if (parsedInterviewStep === null) {
            return res.status(400).json({ error: 'currentInterviewStep is required and must be an integer' });
        }

        let parsedApplicationId: number | undefined;
        if (applicationId !== undefined) {
            const parsed = parseStrictInteger(applicationId);
            if (parsed === null) {
                return res.status(400).json({ error: 'applicationId must be an integer' });
            }
            parsedApplicationId = parsed;
        }

        const updatedApplication = await updateCandidateStageService(
            candidateId,
            parsedInterviewStep,
            parsedApplicationId
        );

        res.json({ message: 'Candidate stage updated successfully', data: updatedApplication });
    } catch (error) {
        if (error instanceof Error) {
            switch (error.message) {
                case 'No applications found for this candidate':
                case 'Application not found for this candidate':
                case 'Interview step not found':
                    return res.status(404).json({ error: error.message });
                case 'Candidate has multiple applications; applicationId is required':
                    return res.status(400).json({ error: error.message });
            }
        }
        res.status(500).json({ error: 'Internal Server Error' });
    }
};

export { addCandidate };