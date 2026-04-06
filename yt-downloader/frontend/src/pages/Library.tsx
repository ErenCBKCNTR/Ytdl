import { useState, useEffect } from 'react';
import axios from 'axios';
import { RefreshCw } from 'lucide-react';
import FileCard from '../components/FileCard';
import VideoPlayer from '../components/VideoPlayer';
import AudioPlayer from '../components/AudioPlayer';

export default function Library() {
  const [files, setFiles] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [playingFile, setPlayingFile] = useState<any | null>(null);

  const fetchFiles = async () => {
    setIsLoading(true);
    try {
      const response = await axios.get('http://localhost:8000/api/files');
      setFiles(response.data.files);
      setError('');
    } catch (err: any) {
      setError('Dosyalar yüklenirken bir hata oluştu.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchFiles();
  }, []);

  const handleDelete = async (filename: string) => {
    try {
      await axios.delete(`http://localhost:8000/api/files/${encodeURIComponent(filename)}`);
      setFiles(files.filter(f => f.filename !== filename));
      if (playingFile && playingFile.filename === filename) {
        setPlayingFile(null);
      }
    } catch (err) {
      alert('Dosya silinemedi.');
    }
  };

  const handleShare = (url: string) => {
    const fullUrl = `http://localhost:8000${url}`;
    navigator.clipboard.writeText(fullUrl);
    alert('Bağlantı panoya kopyalandı!');
  };

  const handlePlay = (file: any) => {
    setPlayingFile(file);
  };

  return (
    <div className="pb-24">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold text-white">İndirilenler</h1>
        <button
          onClick={fetchFiles}
          className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg transition-colors"
        >
          <RefreshCw size={18} className={isLoading ? 'animate-spin' : ''} />
          <span className="hidden sm:inline">Yenile</span>
        </button>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-900/50 border border-red-500 rounded-lg text-red-200">
          {error}
        </div>
      )}

      {isLoading && files.length === 0 ? (
        <div className="flex justify-center items-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
        </div>
      ) : files.length === 0 ? (
        <div className="text-center py-20 text-slate-400 bg-slate-900/50 rounded-xl border border-slate-800">
          <p>Henüz indirilmiş bir dosya bulunmuyor.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {files.map((file) => (
            <FileCard
              key={file.filename}
              file={file}
              onDelete={() => handleDelete(file.filename)}
              onShare={() => handleShare(file.url)}
              onPlay={() => handlePlay(file)}
            />
          ))}
        </div>
      )}

      {playingFile && (
        <div className="fixed bottom-0 left-0 right-0 md:left-64 bg-slate-900 border-t border-slate-700 p-4 shadow-[0_-10px_40px_rgba(0,0,0,0.5)] z-40">
          <div className="max-w-5xl mx-auto flex items-center justify-between gap-4">
            <div className="flex-1 truncate hidden md:block">
              <p className="text-sm font-medium text-white truncate">{playingFile.filename}</p>
            </div>

            <div className="flex-1 w-full max-w-2xl">
              {playingFile.type === 'video' ? (
                <VideoPlayer url={`http://localhost:8000${playingFile.url}`} onClose={() => setPlayingFile(null)} />
              ) : (
                <AudioPlayer url={`http://localhost:8000${playingFile.url}`} />
              )}
            </div>

            <button
              onClick={() => setPlayingFile(null)}
              className="p-2 bg-slate-800 hover:bg-slate-700 rounded-full text-slate-400 hover:text-white transition-colors ml-4 md:ml-0"
            >
              Kapat
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
