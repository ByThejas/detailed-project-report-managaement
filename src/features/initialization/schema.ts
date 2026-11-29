import { z } from 'zod';
import { PROJECT_TYPES, WORK_TYPES } from './types';

export const newDprSchema = z.object({
  projectName: z.string().trim().min(5, 'Enter the project name, e.g. 110/11kV Channapatna New S/S'),
  projectType: z.enum(PROJECT_TYPES),
  workType: z.enum(WORK_TYPES),
  apwCode: z
    .string()
    .trim()
    .max(20, 'The APW code is at most 20 characters, e.g. BB1189'),
  location: z.string().trim().min(2, 'Enter the location or place'),
  zoneId: z.string().min(1, 'Choose a zone'),
  circleId: z.string().min(1, 'Choose a circle'),
  divisionId: z.string().min(1, 'Choose a division'),
  stationCode: z.string(),
});

export type NewDprForm = z.infer<typeof newDprSchema>;
