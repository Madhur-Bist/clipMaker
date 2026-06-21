import { useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload } from 'lucide-react';
import { useUploadVideo } from '../../hooks/useVideo';
import { useNavigate } from 'react-router-dom';

export function FileDropzone() {
  const uploadVideo = useUploadVideo();
  const navigate = useNavigate();

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (acceptedFiles.length === 0) return;
    try {
      const result = await uploadVideo.mutateAsync(acceptedFiles[0]);
      navigate(`/project/${result.projectId}`);
    } catch (err) {
      console.error('Upload failed', err);
    }
  }, [uploadVideo, navigate]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'video/*': ['.mp4', '.mov', '.avi', '.webm'] },
    maxSize: 500 * 1024 * 1024,
    multiple: false,
  });

  return (
    <div
      {...getRootProps()}
      className={`glass p-12 text-center cursor-pointer transition-all ${
        isDragActive ? 'border-cyan-500 bg-cyan-500/5' : 'hover:border-gray-600'
      }`}
    >
      <input {...getInputProps()} />
      <Upload className="w-12 h-12 mx-auto mb-4 text-gray-500" />
      {isDragActive ? (
        <p className="text-lg text-cyan-400">Drop your video here...</p>
      ) : (
        <>
          <p className="text-lg mb-2">Drop a video file here, or click to browse</p>
          <p className="text-sm text-gray-500">MP4, MOV, AVI, WebM — up to 500MB</p>
        </>
      )}
    </div>
  );
}
