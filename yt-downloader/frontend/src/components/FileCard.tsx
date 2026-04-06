import { Trash2, Share2, Play, Video, Music } from 'lucide-react';

interface FileCardProps {
  file: {
    filename: string;
    url: string;
    type: string;
  };
  onDelete: () => void;
  onShare: () => void;
  onPlay: () => void;
}

export default function FileCard({ file, onDelete, onShare, onPlay }: FileCardProps) {
  return (
    <div className="bg-slate-800 border border-slate-700 rounded-xl overflow-hidden shadow-lg transition-transform hover:-translate-y-1">
      <div
        className="aspect-video bg-slate-900 flex items-center justify-center cursor-pointer group relative"
        onClick={onPlay}
      >
        {file.type === 'video' ? (
          <Video size={48} className="text-slate-700 group-hover:scale-110 transition-transform" />
        ) : (
          <Music size={48} className="text-slate-700 group-hover:scale-110 transition-transform" />
        )}

        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
          <div className="w-16 h-16 rounded-full bg-blue-600 flex items-center justify-center text-white shadow-lg">
            <Play size={24} className="ml-1" />
          </div>
        </div>
      </div>

      <div className="p-4">
        <h3 className="text-sm font-medium text-white mb-4 line-clamp-2" title={file.filename}>
          {file.filename}
        </h3>

        <div className="flex items-center gap-2">
          <button
            onClick={onPlay}
            className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors"
          >
            Oynat
          </button>
          <button
            onClick={onShare}
            className="p-2 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-lg transition-colors"
            title="Paylaş"
          >
            <Share2 size={18} />
          </button>
          <button
            onClick={onDelete}
            className="p-2 bg-red-900/50 hover:bg-red-800/80 text-red-400 hover:text-red-300 rounded-lg transition-colors"
            title="Sil"
          >
            <Trash2 size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
