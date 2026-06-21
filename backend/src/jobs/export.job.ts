import { Job } from 'bullmq';
import path from 'path';
import fs from 'fs';
import { Clip } from '../models/Clip';
import { JobModel } from '../models/Job';
import { createZipArchive } from '../utils/storage';
import { env } from '../config/env';

export async function processExport(job: Job): Promise<void> {
  const { projectId } = job.data;

  await JobModel.create({ jobId: `export_${job.id!}`, type: 'export', projectId, status: 'active' });

  try {
    const clips = await Clip.find({ projectId, status: 'ready' });
    const files = clips.map((clip, i) => ({
      name: `clip_${i + 1}_${clip.duration}s.mp4`,
      path: clip.filePath,
    }));

    const outputPath = path.join(env.OUTPUT_DIR, `project_${projectId}_export.zip`);
    await createZipArchive(files, outputPath);
    fs.writeFileSync(path.join(env.OUTPUT_DIR, `project_${projectId}_export_path.txt`), outputPath);

    await JobModel.findOneAndUpdate({ jobId: `export_${job.id!}` }, { status: 'completed', progress: 100 });
  } catch (error: any) {
    await JobModel.findOneAndUpdate({ jobId: `export_${job.id!}` }, { status: 'failed', error: error.message });
    throw error;
  }
}
