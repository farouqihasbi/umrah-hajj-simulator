import { stepsFor } from '../data/madinahMission'

/** alat uji: id langkah misi kedatangan di Madinah */
export const ARRIVAL_STEPS_FOR_TEST: string[] = (stepsFor('tibaMed') ?? []).map((s) => s.id)
