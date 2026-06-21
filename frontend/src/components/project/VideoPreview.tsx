import { Video } from '../../types';

interface VideoPreviewProps {
  video: Video;
}

export function VideoPreview({ video }: VideoPreviewProps) {
  return (
    <div className="glass overflow-hidden">
      <video
        src={video.originalPath ? `/api/videos/${video._id}/stream` : undefined}
        controls
        className="w-full aspect-video bg-black"
        poster={undefined}
      >
        <p className="p-4 text-gray-400 text-sm">Video preview not available in dev mode.</p>
      </video>
      <div className="p-3">
        <p className="text-sm text-gray-400">
          {video.format} | {(video.duration / 60).toFixed(1)} min | {video.resolution?.width}x{video.resolution?.height}
        </p>
      </div>
    </div>
  );
}
