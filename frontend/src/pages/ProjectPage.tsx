import { useParams, useNavigate } from 'react-router-dom';
import { useProject, useDeleteProject } from '../hooks/useProjects';
import { useClips, useDownloadClip, useDeleteClip } from '../hooks/useClips';
import { useAnalysis, useCopyright } from '../hooks/useAnalysis';
import { useTranscript } from '../hooks/useTranscript';
import { ProjectHeader } from '../components/project/ProjectHeader';
import { StatusTracker } from '../components/project/StatusTracker';
import { VideoPreview } from '../components/project/VideoPreview';
import { TranscriptViewer } from '../components/transcript/TranscriptViewer';
import { MomentsTimeline } from '../components/analysis/MomentsTimeline';
import { ClipGrid } from '../components/clips/ClipGrid';
import { TitleSuggestions } from '../components/titles/TitleSuggestions';
import { HashtagCloud } from '../components/titles/HashtagCloud';
import { RiskAnalysis } from '../components/copyright/RiskAnalysis';
import { TransformationScore } from '../components/copyright/TransformationScore';
import { TransformPanel } from '../components/transform/TransformPanel';
import { CaptionStylePicker } from '../components/captions/CaptionStylePicker';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../components/ui/tabs';
import { Button } from '../components/ui/button';
import { ArrowLeft } from 'lucide-react';

export default function ProjectPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, isLoading } = useProject(id);
  const deleteProject = useDeleteProject();
  const downloadClip = useDownloadClip();

  const project = data?.project;
  const videos = data?.videos || [];
  const projectClips = data?.clips || [];
  const analysis = data?.analysis;
  const copyrightData = data?.copyright;
  const jobs = data?.jobs || [];

  const firstVideo = videos[0];
  const { data: transcript } = useTranscript(firstVideo?._id);

  const handleDelete = async () => {
    if (!id) return;
    await deleteProject.mutateAsync(id);
    navigate('/dashboard');
  };

  const handleDownloadClip = (clipId: string) => {
    downloadClip.mutate(clipId);
  };

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-white/5 rounded w-64" />
          <div className="h-64 bg-white/5 rounded-2xl" />
          <div className="h-32 bg-white/5 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8 text-center">
        <p className="text-gray-500">Project not found.</p>
        <Button variant="link" onClick={() => navigate('/dashboard')}>Back to Dashboard</Button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <button onClick={() => navigate('/dashboard')} className="flex items-center gap-1 text-sm text-gray-400 hover:text-white mb-4">
        <ArrowLeft className="w-4 h-4" /> Back to Dashboard
      </button>

      <ProjectHeader project={project} onDelete={handleDelete} />

      {project.status === 'processing' && jobs.length > 0 && (
        <div className="mb-6">
          <StatusTracker jobs={jobs} />
        </div>
      )}

      {project.status === 'error' && (
        <div className="glass p-4 mb-6 border-red-500/30 bg-red-500/5">
          <p className="text-red-400">Error: {project.errorMessage || 'An error occurred during processing.'}</p>
        </div>
      )}

      <Tabs defaultValue="overview" className="mt-6">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="transcript">Transcript</TabsTrigger>
          <TabsTrigger value="clips">Clips</TabsTrigger>
          <TabsTrigger value="ai">AI Suggestions</TabsTrigger>
          <TabsTrigger value="copyright">Copyright</TabsTrigger>
          <TabsTrigger value="transform">Transform</TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <div className="grid lg:grid-cols-2 gap-6">
            {firstVideo && <VideoPreview video={firstVideo} />}
            {analysis && analysis.moments.length > 0 && (
              <MomentsTimeline moments={analysis.moments} />
            )}
          </div>
        </TabsContent>

        <TabsContent value="transcript">
          {transcript ? (
            <TranscriptViewer transcript={transcript} />
          ) : (
            <div className="glass p-8 text-center text-gray-500">
              <p>Transcript not available yet. Processing...</p>
            </div>
          )}
        </TabsContent>

        <TabsContent value="clips">
          <ClipGrid
            clips={projectClips}
            projectId={project._id}
            onDownloadClip={handleDownloadClip}
            onDeleteClip={() => {}}
          />
        </TabsContent>

        <TabsContent value="ai">
          {analysis ? (
            <div className="grid lg:grid-cols-2 gap-6">
              <div className="space-y-6">
                <TitleSuggestions titles={analysis.titles} />
                <HashtagCloud hashtags={analysis.hashtags} />
              </div>
              <div className="space-y-6">
                <CaptionStylePicker />
                {analysis.descriptions && (
                  <div className="glass p-4">
                    <h3 className="text-sm font-medium text-gray-400 mb-3">Descriptions</h3>
                    {analysis.descriptions.youtube && (
                      <div className="mb-2">
                        <p className="text-xs text-red-400">YouTube</p>
                        <p className="text-sm text-gray-300">{analysis.descriptions.youtube}</p>
                      </div>
                    )}
                    {analysis.descriptions.tiktok && (
                      <div className="mb-2">
                        <p className="text-xs text-cyan-400">TikTok</p>
                        <p className="text-sm text-gray-300">{analysis.descriptions.tiktok}</p>
                      </div>
                    )}
                    {analysis.descriptions.instagram && (
                      <div>
                        <p className="text-xs text-pink-400">Instagram</p>
                        <p className="text-sm text-gray-300">{analysis.descriptions.instagram}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="glass p-8 text-center text-gray-500">
              <p>AI analysis not available yet.</p>
            </div>
          )}
        </TabsContent>

        <TabsContent value="copyright">
          {copyrightData ? (
            <div className="grid lg:grid-cols-2 gap-6">
              <RiskAnalysis copyright={copyrightData} />
              <TransformationScore copyright={copyrightData} />
            </div>
          ) : (
            <div className="glass p-8 text-center text-gray-500">
              <p>Copyright analysis not available yet.</p>
            </div>
          )}
        </TabsContent>

        <TabsContent value="transform">
          {analysis ? (
            <TransformPanel analysis={analysis} />
          ) : (
            <div className="glass p-8 text-center text-gray-500">
              <p>Transform content not available yet.</p>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
