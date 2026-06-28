const mockApplicationFindMany = jest.fn();
const mockApplicationUpdate = jest.fn();
const mockInterviewStepFindUnique = jest.fn();

jest.mock('@prisma/client', () => ({
    PrismaClient: jest.fn().mockImplementation(() => ({
        application: { findMany: mockApplicationFindMany, update: mockApplicationUpdate },
        interviewStep: { findUnique: mockInterviewStepFindUnique },
    })),
    Prisma: {},
}));

import { updateCandidateStage } from '../application/services/candidateService';

describe('updateCandidateStage', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('lanza error cuando el candidato no tiene aplicaciones', async () => {
        mockApplicationFindMany.mockResolvedValue([]);

        await expect(updateCandidateStage(1, 3)).rejects.toThrow('No applications found');
        expect(mockApplicationUpdate).not.toHaveBeenCalled();
    });

    it('lanza error cuando hay varias aplicaciones y no se indica applicationId', async () => {
        mockApplicationFindMany.mockResolvedValue([
            { id: 1, candidateId: 1 },
            { id: 2, candidateId: 1 },
        ]);

        await expect(updateCandidateStage(1, 3)).rejects.toThrow('multiple applications');
        expect(mockApplicationUpdate).not.toHaveBeenCalled();
    });

    it('lanza error cuando el applicationId no pertenece al candidato', async () => {
        mockApplicationFindMany.mockResolvedValue([{ id: 7, candidateId: 1 }]);

        await expect(updateCandidateStage(1, 3, 999)).rejects.toThrow('Application not found');
        expect(mockApplicationUpdate).not.toHaveBeenCalled();
    });

    it('lanza error cuando el interview step no existe', async () => {
        mockApplicationFindMany.mockResolvedValue([{ id: 7, candidateId: 1 }]);
        mockInterviewStepFindUnique.mockResolvedValue(null);

        await expect(updateCandidateStage(1, 999)).rejects.toThrow('Interview step not found');
        expect(mockApplicationUpdate).not.toHaveBeenCalled();
    });

    it('actualiza la única aplicación cuando no se indica applicationId', async () => {
        mockApplicationFindMany.mockResolvedValue([{ id: 7, candidateId: 1 }]);
        mockInterviewStepFindUnique.mockResolvedValue({ id: 3 });
        mockApplicationUpdate.mockResolvedValue({ id: 7, currentInterviewStep: 3 });

        const result = await updateCandidateStage(1, 3);

        expect(mockApplicationUpdate).toHaveBeenCalledWith({
            where: { id: 7 },
            data: { currentInterviewStep: 3 },
        });
        expect(result).toEqual({ id: 7, currentInterviewStep: 3 });
    });

    it('actualiza la aplicación indicada cuando applicationId pertenece al candidato', async () => {
        mockApplicationFindMany.mockResolvedValue([
            { id: 7, candidateId: 1 },
            { id: 9, candidateId: 1 },
        ]);
        mockInterviewStepFindUnique.mockResolvedValue({ id: 3 });
        mockApplicationUpdate.mockResolvedValue({ id: 9, currentInterviewStep: 3 });

        const result = await updateCandidateStage(1, 3, 9);

        expect(mockApplicationUpdate).toHaveBeenCalledWith({
            where: { id: 9 },
            data: { currentInterviewStep: 3 },
        });
        expect(result).toEqual({ id: 9, currentInterviewStep: 3 });
    });
});
