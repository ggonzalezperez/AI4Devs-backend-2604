import { PrismaClient } from '@prisma/client';
import { Candidate } from '../../domain/models/Candidate';
import { validateCandidateData } from '../validator';
import { Education } from '../../domain/models/Education';
import { WorkExperience } from '../../domain/models/WorkExperience';
import { Resume } from '../../domain/models/Resume';

const prisma = new PrismaClient();

export const addCandidate = async (candidateData: any) => {
    try {
        validateCandidateData(candidateData); // Validar los datos del candidato
    } catch (error: any) {
        throw new Error(error);
    }

    const candidate = new Candidate(candidateData); // Crear una instancia del modelo Candidate
    try {
        const savedCandidate = await candidate.save(); // Guardar el candidato en la base de datos
        const candidateId = savedCandidate.id; // Obtener el ID del candidato guardado

        // Guardar la educación del candidato
        if (candidateData.educations) {
            for (const education of candidateData.educations) {
                const educationModel = new Education(education);
                educationModel.candidateId = candidateId;
                await educationModel.save();
                candidate.education.push(educationModel);
            }
        }

        // Guardar la experiencia laboral del candidato
        if (candidateData.workExperiences) {
            for (const experience of candidateData.workExperiences) {
                const experienceModel = new WorkExperience(experience);
                experienceModel.candidateId = candidateId;
                await experienceModel.save();
                candidate.workExperience.push(experienceModel);
            }
        }

        // Guardar los archivos de CV
        if (candidateData.cv && Object.keys(candidateData.cv).length > 0) {
            const resumeModel = new Resume(candidateData.cv);
            resumeModel.candidateId = candidateId;
            await resumeModel.save();
            candidate.resumes.push(resumeModel);
        }
        return savedCandidate;
    } catch (error: any) {
        if (error.code === 'P2002') {
            // Unique constraint failed on the fields: (`email`)
            throw new Error('The email already exists in the database');
        } else {
            throw error;
        }
    }
};

export const findCandidateById = async (id: number): Promise<Candidate | null> => {
    try {
        const candidate = await Candidate.findOne(id); // Cambio aquí: pasar directamente el id
        return candidate;
    } catch (error) {
        console.error('Error al buscar el candidato:', error);
        throw new Error('Error al recuperar el candidato');
    }
};

/**
 * Actualiza la fase del proceso de entrevista (currentInterviewStep) de la
 * aplicación de un candidato. Pensado para el movimiento de tarjetas en el
 * tablero kanban.
 *
 * - Si el candidato tiene una única aplicación, se actualiza esa.
 * - Si tiene varias, es obligatorio indicar applicationId para evitar
 *   ambigüedad. La aplicación debe pertenecer al candidato.
 * - El nuevo currentInterviewStep debe corresponder a un InterviewStep existente.
 */
export const updateCandidateStage = async (
    candidateId: number,
    currentInterviewStep: number,
    applicationId?: number
) => {
    const applications = await prisma.application.findMany({
        where: { candidateId },
    });

    if (applications.length === 0) {
        throw new Error('No applications found for this candidate');
    }

    let targetApplication;
    if (applicationId !== undefined) {
        targetApplication = applications.find((application) => application.id === applicationId);
        if (!targetApplication) {
            throw new Error('Application not found for this candidate');
        }
    } else if (applications.length === 1) {
        targetApplication = applications[0];
    } else {
        throw new Error('Candidate has multiple applications; applicationId is required');
    }

    const interviewStep = await prisma.interviewStep.findUnique({
        where: { id: currentInterviewStep },
    });
    if (!interviewStep) {
        throw new Error('Interview step not found');
    }

    return await prisma.application.update({
        where: { id: targetApplication.id },
        data: { currentInterviewStep },
    });
};
