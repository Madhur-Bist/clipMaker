import { motion } from 'framer-motion';
import { UrlInput } from '../components/upload/UrlInput';
import { FileDropzone } from '../components/upload/FileDropzone';
import { Film, Youtube, Video, Music, Globe, Upload } from 'lucide-react';

const sources = [
  { icon: Youtube, label: 'YouTube' },
  { icon: Film, label: 'Vimeo' },
  { icon: Video, label: 'Twitch' },
  { icon: Music, label: 'TikTok' },
  { icon: Globe, label: 'Loom' },
  { icon: Upload, label: 'MP4 URL' },
];

const steps = [
  { number: '01', title: 'Paste URL or Upload', desc: 'Drop any video link or file' },
  { number: '02', title: 'AI Analyzes Content', desc: 'Transcript, moments, and engagement scoring' },
  { number: '03', title: 'Clips Generated', desc: 'Multiple vertical formats with captions' },
  { number: '04', title: 'Download & Share', desc: 'Individual clips or ZIP export' },
];

export default function HomePage() {
  return (
    <div className="min-h-screen">
      <section className="relative pt-32 pb-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-5xl md:text-6xl font-bold mb-6"
          >
            Turn Any Video Into{' '}
            <span className="gradient-text">Viral Shorts</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-xl text-gray-400 mb-12 max-w-2xl mx-auto"
          >
            AI-powered clip generation, captions, and optimization for YouTube Shorts, TikTok, and Reels
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <UrlInput />
          </motion.div>

          <div className="flex items-center gap-4 my-8">
            <div className="flex-1 h-px bg-gray-800" />
            <span className="text-gray-500 text-sm">OR</span>
            <div className="flex-1 h-px bg-gray-800" />
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <FileDropzone />
          </motion.div>
        </div>
      </section>

      <section className="py-16 px-4">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-2xl font-bold text-center mb-8">Supported Sources</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {sources.map((source) => (
              <div key={source.label} className="glass p-4 text-center glass-hover">
                <source.icon className="w-8 h-8 mx-auto mb-2 text-cyan-400" />
                <span className="text-sm text-gray-400">{source.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 px-4">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-2xl font-bold text-center mb-12">How It Works</h2>
          <div className="grid md:grid-cols-4 gap-6">
            {steps.map((step) => (
              <div key={step.number} className="glass p-6 text-center">
                <div className="text-3xl font-bold gradient-text mb-2">{step.number}</div>
                <h3 className="font-semibold mb-1">{step.title}</h3>
                <p className="text-sm text-gray-400">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
