import { useState } from 'react';
import axios from 'axios';
import { X, Download, Video, Music, Loader2, CheckCircle } from 'lucide-react';

interface Format {
  format_id: string;
  label: string;
  ext: string;
  type: string;
}

interface FormatModalProps {
  data: {
    title: string;
    thumbnail: string;
    duration: number;
    video_formats: Format[];
    audio_formats: Format[];
  };
  url: string;
  onClose: () => void;
}

export default function FormatModal({ data, url, onClose }: FormatModalProps) {
  const [activeTab, setActiveTab] = useState<'video' | 'audio'>('video');
  const [downloadingFormat, setDownloadingFormat] = useState<string | null>(null);
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleDownload = async (format: Format) => {
    setDownloadingFormat(format.format_id);
    setError('');
    setDownloadSuccess(false);

    try {
      await axios.post('http://localhost:8000/api/download', {
        url,
        format_id: format.format_id,
        type: format.type
      });
      setDownloadSuccess(true);
      setTimeout(() => {
        onClose();
      }, 2000);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'İndirme sırasında bir hata oluştu.');
    } finally {
      setDownloadingFormat(null);
    }
  };

  const formats = activeTab === 'video' ? data.video_formats : data.audio_formats;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col shadow-2xl">
        <div className="p-4 border-b border-slate-700 flex items-center justify-between">
          <h2 className="text-xl font-semibold text-white">İndirme Seçenekleri</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors">
            <X size={24} />
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1">
          <div className="flex flex-col md:flex-row gap-6 mb-8">
            {data.thumbnail && (
              <img
                src={data.thumbnail}
                alt="Thumbnail"
                className="w-full md:w-48 h-auto object-cover rounded-lg shadow-md"
              />
            )}
            <div>
              <h3 className="text-lg font-medium text-white mb-2 line-clamp-2">{data.title}</h3>
              {data.duration && (
                <p className="text-slate-400 text-sm">
                  Süre: {Math.floor(data.duration / 60)}:{String(data.duration % 60).padStart(2, '0')}
                </p>
              )}
            </div>
          </div>

          <div className="flex border-b border-slate-700 mb-4">
            <button
              className={`flex-1 py-3 text-sm font-medium flex items-center justify-center gap-2 border-b-2 transition-colors ${
                activeTab === 'video' ? 'border-blue-500 text-blue-400' : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
              onClick={() => setActiveTab('video')}
            >
              <Video size={18} /> Video
            </button>
            <button
              className={`flex-1 py-3 text-sm font-medium flex items-center justify-center gap-2 border-b-2 transition-colors ${
                activeTab === 'audio' ? 'border-blue-500 text-blue-400' : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
              onClick={() => setActiveTab('audio')}
            >
              <Music size={18} /> Ses
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-900/50 border border-red-500 rounded-md text-red-200 text-sm">
              {error}
            </div>
          )}

          {downloadSuccess && (
            <div className="mb-4 p-3 bg-green-900/50 border border-green-500 rounded-md text-green-200 text-sm flex items-center gap-2">
              <CheckCircle size={18} /> Başarıyla indirildi! Kütüphaneye gidiliyor...
            </div>
          )}

          <div className="space-y-3">
            {formats.map((format, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between p-3 rounded-lg bg-slate-800 border border-slate-700 hover:border-slate-600 transition-colors"
              >
                <div>
                  <div className="font-medium text-white">{format.label}</div>
                  <div className="text-xs text-slate-400 uppercase">{format.ext}</div>
                </div>
                <button
                  onClick={() => handleDownload(format)}
                  disabled={downloadingFormat !== null}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-700 text-white text-sm font-medium rounded-md transition-colors"
                >
                  {downloadingFormat === format.format_id ? (
                    <>
                      <Loader2 size={16} className="animate-spin" /> İndiriliyor
                    </>
                  ) : (
                    <>
                      <Download size={16} /> İndir
                    </>
                  )}
                </button>
              </div>
            ))}

            {formats.length === 0 && (
              <div className="text-center text-slate-500 py-8">
                Bu format için uygun seçenek bulunamadı.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
