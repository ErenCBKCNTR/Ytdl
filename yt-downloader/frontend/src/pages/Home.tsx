import { useState } from 'react';
import axios from 'axios';
import { Search, Loader2 } from 'lucide-react';
import FormatModal from '../components/FormatModal';

export default function Home() {
  const [url, setUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [analyzeData, setAnalyzeData] = useState(null);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url) return;

    setIsLoading(true);
    setError('');

    try {
      const response = await axios.post('http://localhost:8000/api/analyze', { url });
      setAnalyzeData(response.data);
      setShowModal(true);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'URL analiz edilirken bir hata oluştu.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh]">
      <h1 className="text-4xl md:text-5xl font-bold mb-8 text-center bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
        YouTube Video ve Ses İndirici
      </h1>

      <p className="text-slate-400 mb-8 text-center max-w-lg">
        Herhangi bir YouTube bağlantısını aşağıya yapıştırın ve videoyu veya sadece sesi istediğiniz kalitede indirin.
      </p>

      <form onSubmit={handleAnalyze} className="w-full max-w-2xl relative flex items-center">
        <div className="absolute left-4 text-slate-500">
          <Search size={20} />
        </div>
        <input
          type="url"
          placeholder="https://www.youtube.com/watch?v=..."
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          className="w-full bg-slate-900 border border-slate-700 rounded-full py-4 pl-12 pr-36 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors text-white"
          required
        />
        <button
          type="submit"
          disabled={isLoading || !url}
          className="absolute right-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 disabled:cursor-not-allowed text-white px-6 py-2 rounded-full font-medium transition-colors flex items-center gap-2"
        >
          {isLoading ? (
            <>
              <Loader2 size={18} className="animate-spin" />
              <span>Analiz...</span>
            </>
          ) : (
            'Onayla'
          )}
        </button>
      </form>

      {error && (
        <div className="mt-4 p-4 bg-red-900/50 border border-red-500 rounded-lg text-red-200">
          {error}
        </div>
      )}

      {showModal && analyzeData && (
        <FormatModal
          data={analyzeData}
          url={url}
          onClose={() => setShowModal(false)}
        />
      )}
    </div>
  );
}
