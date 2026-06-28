const mockPositionFindUnique = jest.fn();
const mockApplicationFindMany = jest.fn();

jest.mock('@prisma/client', () => ({
    PrismaClient: jest.fn().mockImplementation(() => ({
        position: { findUnique: mockPositionFindUnique },
        application: { findMany: mockApplicationFindMany },
    })),
    Prisma: {},
}));

import { getCandidatesByPosition } from '../application/services/positionService';

describe('getCandidatesByPosition', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('devuelve null cuando la posición no existe', async () => {
        mockPositionFindUnique.mockResolvedValue(null);

        const result = await getCandidatesByPosition(999);

        expect(result).toBeNull();
        expect(mockApplicationFindMany).not.toHaveBeenCalled();
    });

    it('mapea las aplicaciones y calcula la puntuación media', async () => {
        mockPositionFindUnique.mockResolvedValue({ id: 1 });
        mockApplicationFindMany.mockResolvedValue([
            {
                id: 10,
                candidate: { id: 1, firstName: 'John', lastName: 'Doe' },
                interviewStep: { id: 2, name: 'Technical Interview' },
                interviews: [{ score: 4 }, { score: 5 }, { score: null }],
            },
        ]);

        const result = await getCandidatesByPosition(1);

        expect(result).toEqual([
            {
                applicationId: 10,
                candidateId: 1,
                fullName: 'John Doe',
                currentInterviewStep: 2,
                currentInterviewStepName: 'Technical Interview',
                averageScore: 4.5,
            },
        ]);
    });

    it('devuelve averageScore null cuando no hay entrevistas', async () => {
        mockPositionFindUnique.mockResolvedValue({ id: 1 });
        mockApplicationFindMany.mockResolvedValue([
            {
                id: 11,
                candidate: { id: 3, firstName: 'Carlos', lastName: 'García' },
                interviewStep: { id: 1, name: 'Initial Screening' },
                interviews: [],
            },
        ]);

        const result = await getCandidatesByPosition(1);

        expect(result).not.toBeNull();
        expect(result![0].averageScore).toBeNull();
    });
});
