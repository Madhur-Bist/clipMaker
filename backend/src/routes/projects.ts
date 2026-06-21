import { Router } from 'express';
import { createProject, getProjects, getProject, deleteProject } from '../controllers/project.controller';
import { z } from 'zod';
import { validate } from '../middleware/validate';

const router = Router();
const createProjectSchema = z.object({
  name: z.string().optional(),
  sourceType: z.enum(['url', 'upload']),
  sourceUrl: z.string().url().optional(),
});

router.post('/', validate(createProjectSchema), createProject);
router.get('/', getProjects);
router.get('/:id', getProject);
router.delete('/:id', deleteProject);

export default router;
