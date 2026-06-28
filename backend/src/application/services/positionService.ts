import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Recupera todos los candidatos en proceso para una posición concreta.
 * Por cada aplicación devuelve el nombre completo del candidato, la fase
 * actual del proceso (currentInterviewStep) y la puntuación media de sus
 * entrevistas. Devuelve null si la posición no existe.
 */
export const getCandidatesByPosition = async (positionId: number) => {
    const position = await prisma.position.findUnique({
        where: { id: positionId },
    });
    if (!position) {
        return null;
    }

    const applications = await prisma.application.findMany({
        where: { positionId },
        include: {
            candidate: {
                select: { id: true, firstName: true, lastName: true },
            },
            interviewStep: {
                select: { id: true, name: true },
            },
            interviews: {
                select: { score: true },
            },
        },
    });

    return applications.map((application) => {
        const scores = application.interviews
            .map((interview) => interview.score)
            .filter((score): score is number => score !== null && score !== undefined);

        const averageScore =
            scores.length > 0
                ? scores.reduce((total, score) => total + score, 0) / scores.length
                : null;

        return {
            applicationId: application.id,
            candidateId: application.candidate.id,
            fullName: `${application.candidate.firstName} ${application.candidate.lastName}`,
            currentInterviewStep: {
                id: application.interviewStep.id,
                name: application.interviewStep.name,
            },
            averageScore,
        };
    });
};
